import { z } from "zod";

export const createCouponSchema = z.object({
  code: z.string().min(3).max(20).toUpperCase(),
  discountPct: z.number().int().min(1).max(100),
  expiryDate: z.string().datetime()
});

export const updateCouponStatusSchema = z.object({
  isActive: z.boolean()
});

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponStatusInput = z.infer<typeof updateCouponStatusSchema>;
