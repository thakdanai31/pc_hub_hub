import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { requireStaff } from "../middlewares/role-guard.js";
import { validate } from "../middlewares/validate.js";
import {
  createClaimSchema,
  updateClaimStatusSchema,
  claimIdParamSchema,
} from "../schemas/claim.schema.js";
import * as ctrl from "../controllers/claim.controller.js";

const router = Router();

// Customer
router.post(
  "/",
  authenticate,
  validate(createClaimSchema),
  ctrl.createClaim,
);
router.get("/my", authenticate, ctrl.getMyClaims);

// Admin
router.get("/", authenticate, requireStaff, ctrl.getAllClaims);
router.patch(
  "/:id/status",
  authenticate,
  requireStaff,
  validate(claimIdParamSchema, "params"),
  validate(updateClaimStatusSchema),
  ctrl.updateClaimStatus,
);

export default router;
