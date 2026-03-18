import { prisma } from "../lib/prisma.js";
import { errors } from "../lib/errors.js";
import type { CreateClaimInput, UpdateClaimStatusInput } from "../schemas/claim.schema.js";

export async function createClaim(userId: string, input: CreateClaimInput) {
  // Verify order belongs to user
  const order = await prisma.purchaseOrder.findUnique({
    where: { id: input.orderId },
    include: { items: true }
  });

  if (!order) throw errors.notFound("ไม่พบคำสั่งซื้อ");
  if (order.userId !== userId) throw errors.forbidden("คำสั่งซื้อนี้ไม่ได้เป็นของคุณ");

  // Verify product is in order
  const hasProduct = order.items.some(i => i.productId === input.productId);
  if (!hasProduct) throw errors.badRequest("ไม่พบสินค้านี้ในคำสั่งซื้อของคุณ");

  return prisma.claim.create({
    data: {
      userId,
      orderId: input.orderId,
      productId: input.productId,
      issueDescription: input.issueDescription,
    },
    include: {
      product: { select: { name: true, sku: true } },
      order: { select: { orderNumber: true } }
    }
  });
}

export async function getMyClaims(userId: string) {
  return prisma.claim.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: { images: { where: { isPrimary: true }, take: 1 } }
      },
      order: { select: { orderNumber: true } }
    }
  });
}

export async function getAllClaims() {
  return prisma.claim.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      product: { select: { name: true, sku: true } },
      order: { select: { orderNumber: true } }
    }
  });
}

export async function updateClaimStatus(claimId: string, input: UpdateClaimStatusInput) {
  const claim = await prisma.claim.findUnique({ where: { id: claimId } });
  if (!claim) throw errors.notFound("ไม่พบรายการเคลม");

  return prisma.claim.update({
    where: { id: claimId },
    data: {
      status: input.status,
      adminNote: input.adminNote
    },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      product: { select: { name: true, sku: true } },
      order: { select: { orderNumber: true } }
    }
  });
}
