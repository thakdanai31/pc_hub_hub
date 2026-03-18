import { Router } from "express";
import authRoutes from "./auth.routes.js";
import categoryRoutes from "./category.routes.js";
import couponRoutes from "./coupon.routes.js"; // Added import
import brandRoutes from "./brand.routes.js";
import productRoutes from "./product.routes.js";
import cartRoutes from "./cart.routes.js";
import orderRoutes from "./order.routes.js";
import paymentRoutes from "./payment.routes.js";
import inventoryRoutes from "./inventory.routes.js";
import userRoutes from "./user.routes.js";
import claimRoutes from "./claim.routes.js";

const router = Router();

// Domain routes
router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/coupons", couponRoutes); // Added route usage
router.use("/brands", brandRoutes);
router.use("/products", productRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/users", userRoutes);
router.use("/claims", claimRoutes);

export default router;
