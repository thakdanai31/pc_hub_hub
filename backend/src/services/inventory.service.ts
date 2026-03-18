import { prisma } from "../lib/prisma.js";
import { errors } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import type {
  CreateInventoryTransactionInput,
  InventoryQuery,
} from "../schemas/inventory.schema.js";
import type {
  Prisma,
  InventoryTransactionType,
} from "../generated/prisma/client.js";

// Types that increase stock
const STOCK_IN_TYPES: InventoryTransactionType[] = [
  "RESTOCK",
  "ADJUSTMENT_IN",
  "RETURN_IN",
];
// Types that decrease stock
const STOCK_OUT_TYPES: InventoryTransactionType[] = [
  "ADJUSTMENT_OUT",
  "RETURN_OUT",
];

export async function createTransaction(
  input: CreateInventoryTransactionInput,
) {
  const type: InventoryTransactionType = input.type;
  const isStockOut = STOCK_OUT_TYPES.includes(type);
  const stockChange = isStockOut ? -input.quantity : input.quantity;

  const result = await prisma.$transaction(async (tx) => {
    // 1. Check product existence and get current name for logging
    const product = await tx.product.findUnique({
      where: { id: input.productId },
      select: { id: true, sku: true, name: true, stockQty: true },
    });
    if (!product) throw errors.notFound("Product not found");

    // 2. Perform atomic update
    // If it's a stock-out, we must ensure we have enough stock
    const updateWhere: Prisma.ProductWhereUniqueInput = { id: input.productId };
    if (isStockOut) {
      (updateWhere as any).stockQty = { gte: input.quantity };
    }

    const updateResult = await tx.product.updateMany({
      where: updateWhere as Prisma.ProductWhereInput,
      data: {
        stockQty: { increment: stockChange },
      },
    });

    if (updateResult.count !== 1) {
      throw errors.badRequest(
        `Insufficient stock for "${product.name}". Available: ${product.stockQty}, Requested: ${input.quantity}`,
      );
    }

    // 3. Log the transaction
    return tx.inventoryTransaction.create({
      data: {
        productId: input.productId,
        type,
        quantity: stockChange,
        note: input.note ?? null,
      },
    });
  });

  logger.info(
    `Inventory ${type}: product ${input.productId}, qty ${stockChange}`,
    "InventoryService",
  );

  return result;
}

export async function findAll(query: InventoryQuery) {
  const { page, limit, productId, type } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.InventoryTransactionWhereInput = {};
  if (productId) where.productId = productId;
  if (type) where.type = type;

  const [transactions, total] = await Promise.all([
    prisma.inventoryTransaction.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: { id: true, sku: true, name: true, stockQty: true },
        },
      },
    }),
    prisma.inventoryTransaction.count({ where }),
  ]);

  return { transactions, total, page, limit };
}

// Get low stock products
export async function getLowStockProducts(threshold = 10) {
  return prisma.product.findMany({
    where: { stockQty: { lte: threshold }, isActive: true },
    orderBy: { stockQty: "asc" },
    select: { id: true, sku: true, name: true, stockQty: true },
  });
}
