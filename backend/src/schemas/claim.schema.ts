import { z } from "zod";

export const createClaimSchema = z.object({
  orderId: z.string().min(1),
  productId: z.string().min(1),
  issueDescription: z.string().min(10, "กรุณาระบุรายละเอียดปัญหาอย่างน้อย 10 ตัวอักษร"),
});

export const updateClaimStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "IN_REVIEW",
    "SENT_TO_MANUFACTURER",
    "COMPLETED",
    "REJECTED",
  ]),
  adminNote: z.string().optional(),
});

export const claimIdParamSchema = z.object({
  id: z.string().min(1),
});

export type CreateClaimInput = z.infer<typeof createClaimSchema>;
export type UpdateClaimStatusInput = z.infer<typeof updateClaimStatusSchema>;
export type ClaimIdParam = z.infer<typeof claimIdParamSchema>;
