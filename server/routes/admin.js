import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import rateLimit from "../middleware/rateLimit.js";
import requireAdmin from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import { login, me, changePassword } from "../controllers/authController.js";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/adminProductController.js";
import { updateSettings } from "../controllers/adminSettingsController.js";
import {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
} from "../controllers/adminServiceController.js";
import {
  listOrders,
  getOrderStats,
  getOrder,
  updateOrder,
} from "../controllers/adminOrderController.js";
import { getDashboard } from "../controllers/adminDashboardController.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many sign-in attempts. Please try again in 15 minutes.",
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many password attempts. Please try again in 15 minutes.",
});

router.post("/login", loginLimiter, asyncHandler(login));
router.get("/me", requireAdmin, asyncHandler(me));
router.put("/password", passwordLimiter, requireAdmin, asyncHandler(changePassword));

router.get("/dashboard", requireAdmin, asyncHandler(getDashboard));

router.get("/products", requireAdmin, asyncHandler(listProducts));
router.get("/products/:id", requireAdmin, asyncHandler(getProduct));
router.post("/products", requireAdmin, upload.array("images", 6), asyncHandler(createProduct));
router.put("/products/:id", requireAdmin, upload.array("images", 6), asyncHandler(updateProduct));
router.delete("/products/:id", requireAdmin, asyncHandler(deleteProduct));

router.get("/services", requireAdmin, asyncHandler(listServices));
router.get("/services/:id", requireAdmin, asyncHandler(getService));
router.post("/services", requireAdmin, upload.single("image"), asyncHandler(createService));
router.put("/services/:id", requireAdmin, upload.single("image"), asyncHandler(updateService));
router.delete("/services/:id", requireAdmin, asyncHandler(deleteService));

router.put("/settings", requireAdmin, upload.single("payment_qr_image"), asyncHandler(updateSettings));

router.get("/orders/stats", requireAdmin, asyncHandler(getOrderStats));
router.get("/orders", requireAdmin, asyncHandler(listOrders));
router.get("/orders/:id", requireAdmin, asyncHandler(getOrder));
router.patch("/orders/:id", requireAdmin, asyncHandler(updateOrder));

export default router;
