import { prisma } from "../lib/prisma.js";
import { errors } from "../lib/errors.js";
import type { CreateCouponInput, UpdateCouponStatusInput } from "../schemas/coupon.schema.js";

export async function findAll() {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" }
  });
  return coupons.map(c => ({
    ...c,
    discountPct: Number(c.discountPct)
  }));
}

export async function create(input: CreateCouponInput) {
  const existing = await prisma.coupon.findUnique({ where: { code: input.code } });
  if (existing) throw errors.conflict(`โค้ดส่วนลด ${input.code} ซ้ำในระบบแล้ว`);

  let parsedDate: Date;
  try {
    parsedDate = new Date(input.expiryDate);
    if (isNaN(parsedDate.getTime())) {
      throw new Error();
    }
  } catch (error) {
    throw errors.badRequest("รูปแบบวันที่หมดอายุไม่ถูกต้อง");
  }
  
  const coupon = await prisma.coupon.create({
    data: {
      code: input.code,
      discountPct: input.discountPct,
      expiryDate: parsedDate
    }
  });

  return {
    ...coupon,
    discountPct: Number(coupon.discountPct)
  };
}

export async function toggleStatus(id: string, isActive: boolean) {
  const coupon = await prisma.coupon.update({
    where: { id },
    data: { isActive }
  });

  return {
    ...coupon,
    discountPct: Number(coupon.discountPct)
  };
}

export async function remove(id: string) {
  return prisma.coupon.delete({ where: { id } });
}

export async function validate(code: string) {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon) throw errors.notFound("Invalid coupon code");
  if (!coupon.isActive) throw errors.badRequest("Coupon is no longer active");
  if (new Date() > coupon.expiryDate) throw errors.badRequest("Coupon has expired");
  
  return {
    code: coupon.code,
    discountPct: Number(coupon.discountPct)
  };
}
