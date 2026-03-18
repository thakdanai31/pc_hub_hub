import { prisma } from "../lib/prisma.js";
import { errors } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import type {
  CreateProductInput,
  ProductQuery,
  UpdateProductInput,
} from "../schemas/product.schema.js";
import type { Prisma } from "../generated/prisma/client.js";
import slugify from "slugify";
import { uploadImage, cloudinary } from "../lib/cloudinary.js";

/**
 * Helper สำหรับสร้าง Slug ที่ปลอดภัยต่อ TypeScript
 */
const generateSlug = (text: string): string => {
  const fn =
    typeof slugify === "function"
      ? slugify
      : (slugify as unknown as { default: typeof slugify }).default;
  return fn(text, { lower: true, strict: true });
};

export async function findAll(query: ProductQuery) {
  const {
    page = 1,
    limit = 12,
    search,
    categoryId,
    brandId,
    minPrice,
    maxPrice,
    isActive,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    isDeleted: false,
  };

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { sku: { contains: search } },
      { description: { contains: search } },
    ];
  }

  if (categoryId) where.categoryId = categoryId;
  if (brandId) where.brandId = brandId;
  if (isActive !== undefined) where.isActive = isActive;

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = minPrice;
    if (maxPrice !== undefined) where.price.lte = maxPrice;
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function findById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id, isDeleted: false },
    include: {
      category: true,
      brand: true,
      images: { orderBy: { sortOrder: "asc" } },
      attributes: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!product) throw errors.notFound("Product not found");
  return product;
}

export async function findBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug, isDeleted: false },
    include: {
      category: true,
      brand: true,
      images: { orderBy: { sortOrder: "asc" } },
      attributes: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!product) throw errors.notFound("Product not found");
  return product;
}

export async function create(input: CreateProductInput) {
  const slug = generateSlug(input.name);

  let finalSlug = slug;
  let count = 1;
  while (await prisma.product.findUnique({ where: { slug: finalSlug } })) {
    finalSlug = `${slug}-${count++}`;
  }

  return prisma.product.create({
    data: {
      sku: input.sku,
      slug: finalSlug,
      name: input.name,
      description: input.description,
      price: input.price,
      stockQty: input.stockQty,
      warrantyMonths: input.warrantyMonths ?? 0,
      isActive: input.isActive ?? true,
      categoryId: input.categoryId,
      brandId: input.brandId,
      attributes: {
        create: input.attributes?.map((attr) => ({
          name: attr.name,
          value: attr.value,
        })),
      },
    },
    include: {
      category: true,
      brand: true,
      attributes: true,
    },
  });
}

export async function update(id: string, input: UpdateProductInput) {
  const existingProduct = await findById(id);

  // Check SKU uniqueness if changed
  if (input.sku && input.sku !== existingProduct.sku) {
    const skuExists = await prisma.product.findFirst({
      where: {
        sku: input.sku,
        id: { not: id } // Must not be the current product
      }
    });
    if (skuExists) {
      throw errors.conflict(`รหัส SKU '${input.sku}' มีในระบบแล้ว กรุณาใช้รหัสอื่น`, "SKU_ALREADY_EXISTS");
    }
  }

  const data: Prisma.ProductUpdateInput = { ...input };
  if (input.name && input.name !== existingProduct.name) {
    const slug = generateSlug(input.name);
    let finalSlug = slug;
    let count = 1;
    // Handle unique slug collisions (excluding current product)
    while (await prisma.product.findFirst({ 
      where: { 
        slug: finalSlug,
        id: { not: id }
      } 
    })) {
      finalSlug = `${slug}-${count++}`;
    }
    data.slug = finalSlug;
  }

  return prisma.product.update({
    where: { id },
    data,
    include: {
      category: true,
      brand: true,
    },
  });
}

export async function remove(id: string, force: boolean = false) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      _count: { select: { orderItems: true } }
    }
  });

  if (!product) throw errors.notFound("Product not found");

  if (force) {
    await prisma.$transaction([
      prisma.productImage.deleteMany({ where: { productId: id } }),
      prisma.productAttribute.deleteMany({ where: { productId: id } }),
      prisma.cartItem.deleteMany({ where: { productId: id } }),
      prisma.inventoryTransaction.deleteMany({ where: { productId: id } }),
      prisma.claim.deleteMany({ where: { productId: id } }),
      prisma.orderItem.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);
    logger.info(`HARD DELETE: Product ${product.sku} removed`, "ProductService");
    return;
  }

  if (product._count.orderItems > 0) {
    await prisma.product.update({
      where: { id },
      data: { isDeleted: true, isActive: false },
    });
    logger.info(`SOFT DELETE: Product ${product.sku} (linked to orders)`, "ProductService");
  } else {
    await prisma.$transaction([
      prisma.productImage.deleteMany({ where: { productId: id } }),
      prisma.productAttribute.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);
    logger.info(`HARD DELETE: Product ${product.sku} (no dependencies)`, "ProductService");
  }
}

/** 📸 ระบบเพิ่มรูปภาพสินค้าผ่าน Cloudinary */
export async function addImage(
  productId: string,
  fileBuffer: Buffer,
  isPrimary: boolean,
) {
  await findById(productId);

  const result = await uploadImage(fileBuffer, 'pc-hub/products');
  
  return prisma.productImage.create({
    data: {
      productId,
      imageUrl: result.secureUrl,
      isPrimary,
      sortOrder: 0
    }
  });
}

export async function removeImage(productId: string, imageId: string) {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  
  if (image) {
    return prisma.productImage.delete({
      where: { id: imageId, productId },
    });
  }
  
  throw errors.notFound("Image not found");
}

export async function updateAttributes(
  productId: string,
  attributes: { name: string; value: string }[],
) {
  await findById(productId);

  return prisma.$transaction(async (tx) => {
    await tx.productAttribute.deleteMany({ where: { productId } });
    return tx.product.update({
      where: { id: productId },
      data: {
        attributes: {
          create: attributes.map((attr) => ({
            name: attr.name,
            value: attr.value,
          })),
        },
      },
      include: { attributes: true },
    });
  });
}
