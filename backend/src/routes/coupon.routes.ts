import { Router } from "express";
import * as controller from "../controllers/coupon.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireAdmin } from "../middlewares/role-guard.js";
import { validate } from "../middlewares/validate.js";
import { createCouponSchema, updateCouponStatusSchema } from "../schemas/coupon.schema.js";

const router = Router();

// Public route for customer validation
router.get("/validate", controller.validate);

// Admin-only routes
router.use(authenticate, requireAdmin);
router.get("/", controller.findAll);
router.post("/", validate(createCouponSchema), controller.create);
router.patch("/:id/status", validate(updateCouponStatusSchema), controller.toggleStatus);
router.delete("/:id", controller.remove);

export default router;
