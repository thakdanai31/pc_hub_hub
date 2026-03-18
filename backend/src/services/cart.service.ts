import { prisma } from "../lib/prisma.js";
import { errors } from "../lib/errors.js";
import type {
  AddToCartInput,
  UpdateCartItemInput,
} from "../schemas/cart.schema.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Type-guard: is this a Prisma P2002 (unique-constraint) error? */
function isP2002(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "P2002"
  );
}

/** Standard include shape used whenever we load a cart with its items. */
const cartInclude = {
  items: {
    include: {
      product: {
        include: {
          brand: true,
          images: { where: { isPrimary: true }, take: 1 },
        },
      },
    },
  },
} as const;

// ---------------------------------------------------------------------------
// getOrCreateActiveCart
//
// Cart.userId is @unique → each user can have AT MOST one Cart row.
// When the previous cart was CHECKED_OUT or ABANDONED we must reactivate it
// (and clear its stale items) instead of trying to INSERT a new row.
// ---------------------------------------------------------------------------

async function getOrCreateActiveCart(userId: string) {
  // 1. Fast path – existing ACTIVE cart.
  const activeCart = await prisma.cart.findUnique({
    where: { userId },
    include: cartInclude,
  });

  if (activeCart && activeCart.status === "ACTIVE") {
    return activeCart;
  }

  // 2. A cart row exists but it is NOT active (CHECKED_OUT / ABANDONED).
  //    Reactivate it and wipe old items so the user starts fresh.
  if (activeCart) {
    await prisma.cartItem.deleteMany({ where: { cartId: activeCart.id } });
    return prisma.cart.update({
      where: { id: activeCart.id },
      data: { status: "ACTIVE" },
      include: cartInclude,
    });
  }

  // 3. No cart row at all → create one.
  //    Catch P2002 in case a concurrent request already inserted.
  try {
    return await prisma.cart.create({
      data: { userId },
      include: cartInclude,
    });
  } catch (err: unknown) {
    if (isP2002(err)) {
      // Another request won the race – just fetch whatever exists now.
      const fallback = await prisma.cart.findUnique({
        where: { userId },
        include: cartInclude,
      });
      if (fallback) {
        // If it's not active yet, reactivate.
        if (fallback.status !== "ACTIVE") {
          await prisma.cartItem.deleteMany({ where: { cartId: fallback.id } });
          return prisma.cart.update({
            where: { id: fallback.id },
            data: { status: "ACTIVE" },
            include: cartInclude,
          });
        }
        return fallback;
      }
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function getCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);

  let itemCount = 0;
  let subTotal = 0;

  for (const item of cart.items) {
    itemCount += item.quantity;
    subTotal += Number(item.unitPrice) * item.quantity;
  }

  return { ...cart, itemCount, subTotal };
}

export async function addItem(userId: string, input: AddToCartInput) {
  const cart = await getOrCreateActiveCart(userId);

  // Wrap the upsert + stock-check in a transaction for atomicity.
  await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: input.productId },
    });
    if (!product) throw errors.notFound("Product not found");
    if (!product.isActive) throw errors.badRequest("Product is not available");
    if (product.stockQty < input.quantity) {
      throw errors.badRequest(
        `Insufficient stock. Available: ${product.stockQty}`,
      );
    }

    // Upsert: create if new, increment quantity if existing.
    // Wrapped in try/catch for P2002 safety on the composite key.
    try {
      await tx.cartItem.upsert({
        where: {
          cartId_productId: { cartId: cart.id, productId: input.productId },
        },
        update: {
          quantity: { increment: input.quantity },
          unitPrice: product.price,
        },
        create: {
          cartId: cart.id,
          productId: input.productId,
          quantity: input.quantity,
          unitPrice: product.price,
        },
      });
    } catch (err: unknown) {
      if (isP2002(err)) {
        // Concurrent insert won the race – just increment instead.
        await tx.cartItem.update({
          where: {
            cartId_productId: { cartId: cart.id, productId: input.productId },
          },
          data: {
            quantity: { increment: input.quantity },
            unitPrice: product.price,
          },
        });
      } else {
        throw err;
      }
    }

    // Re-check total quantity against stock after incrementing.
    const updatedItem = await tx.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId: input.productId },
      },
    });

    if (updatedItem && updatedItem.quantity > product.stockQty) {
      // Cap at max stock instead of leaving it over.
      await tx.cartItem.update({
        where: {
          cartId_productId: { cartId: cart.id, productId: input.productId },
        },
        data: { quantity: product.stockQty },
      });
      throw errors.badRequest(
        `Insufficient stock. Max available: ${product.stockQty}`,
      );
    }
  });

  return getCart(userId);
}

export async function updateItemQuantity(
  userId: string,
  productId: string,
  input: UpdateCartItemInput,
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });
  if (!product) throw errors.notFound("Product not found");
  if (input.quantity > product.stockQty) {
    throw errors.badRequest(
      `Insufficient stock. Available: ${product.stockQty}`,
    );
  }

  const cart = await getOrCreateActiveCart(userId);
  const existingItem = cart.items.find((item) => item.productId === productId);
  if (!existingItem) {
    throw errors.notFound("Item not found in cart");
  }

  await prisma.cartItem.update({
    where: {
      cartId_productId: { cartId: cart.id, productId },
    },
    data: { quantity: input.quantity, unitPrice: product.price },
  });

  return getCart(userId);
}

export async function removeItem(userId: string, productId: string) {
  const cart = await getOrCreateActiveCart(userId);
  const existingItem = cart.items.find((item) => item.productId === productId);
  if (!existingItem) {
    throw errors.notFound("Item not found in cart");
  }

  await prisma.cartItem.delete({
    where: {
      cartId_productId: { cartId: cart.id, productId },
    },
  });

  return getCart(userId);
}

export async function clearCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
}

/** Nuclear reset: wipe ALL carts and items for a user so they start fresh. */
export async function nukeUserCarts(userId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { cart: { userId } } });
    await tx.cart.deleteMany({ where: { userId } });
  });
}
