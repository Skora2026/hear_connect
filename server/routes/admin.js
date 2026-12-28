import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import rateLimit from "../middleware/rateLimit.js";
import requireAdmin from "../middleware/auth.js";
import upload, { verifyUploadedImages } from "../middleware/upload.js";
import { login, logout, me, changePassword } from "../controllers/authController.js";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  setProductStatus,
  deleteProduct,
} from "../controllers/adminProductController.js";
import { updateSettings, sendTestEmail } from "../controllers/adminSettingsController.js";
import {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
} from "../controllers/adminServiceController.js";
import {
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
} from "../controllers/adminPostController.js";
import {
  listOrders,
  getOrderStats,
  getOrder,
  getOrderProof,
  updateOrder,
  exportOrders,
} from "../controllers/adminOrderController.js";
import {
  listEnquiries,
  getEnquiryStats,
  getEnquiry,
  updateEnquiry,
  deleteEnquiry,
} from "../controllers/adminEnquiryController.js";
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
router.post("/logout", logout);
router.get("/me", requireAdmin, asyncHandler(me));
router.put("/password", passwordLimiter, requireAdmin, asyncHandler(changePassword));

router.get("/dashboard", requireAdmin, asyncHandler(getDashboard));

router.get("/products", requireAdmin, asyncHandler(listProducts));
router.get("/products/:id", requireAdmin, asyncHandler(getProduct));
router.post("/products", requireAdmin, upload.array("images", 6), verifyUploadedImages, asyncHandler(createProduct));
router.put("/products/:id", requireAdmin, upload.array("images", 6), verifyUploadedImages, asyncHandler(updateProduct));
router.patch("/products/:id/status", requireAdmin, asyncHandler(setProductStatus));
router.delete("/products/:id", requireAdmin, asyncHandler(deleteProduct));

router.get("/services", requireAdmin, asyncHandler(listServices));
router.get("/services/:id", requireAdmin, asyncHandler(getService));
router.post("/services", requireAdmin, upload.single("image"), verifyUploadedImages, asyncHandler(createService));
router.put("/services/:id", requireAdmin, upload.single("image"), verifyUploadedImages, asyncHandler(updateService));
router.delete("/services/:id", requireAdmin, asyncHandler(deleteService));

router.get("/posts", requireAdmin, asyncHandler(listPosts));
router.get("/posts/:id", requireAdmin, asyncHandler(getPost));
router.post("/posts", requireAdmin, upload.single("image"), verifyUploadedImages, asyncHandler(createPost));
router.put("/posts/:id", requireAdmin, upload.single("image"), verifyUploadedImages, asyncHandler(updatePost));
router.delete("/posts/:id", requireAdmin, asyncHandler(deletePost));

router.put("/settings", requireAdmin, upload.single("payment_qr_image"), verifyUploadedImages, asyncHandler(updateSettings));
router.post("/test-email", requireAdmin, asyncHandler(sendTestEmail));

router.get("/orders/stats", requireAdmin, asyncHandler(getOrderStats));
router.get("/orders/export", requireAdmin, asyncHandler(exportOrders));
router.get("/orders", requireAdmin, asyncHandler(listOrders));
router.get("/orders/:id/proof", requireAdmin, asyncHandler(getOrderProof));
router.get("/orders/:id", requireAdmin, asyncHandler(getOrder));
router.patch("/orders/:id", requireAdmin, asyncHandler(updateOrder));

router.get("/enquiries/stats", requireAdmin, asyncHandler(getEnquiryStats));
router.get("/enquiries", requireAdmin, asyncHandler(listEnquiries));
router.get("/enquiries/:id", requireAdmin, asyncHandler(getEnquiry));
router.patch("/enquiries/:id", requireAdmin, asyncHandler(updateEnquiry));
router.delete("/enquiries/:id", requireAdmin, asyncHandler(deleteEnquiry));

export default router;
