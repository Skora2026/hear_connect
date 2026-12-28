import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import rateLimit from "../middleware/rateLimit.js";
import upload, { proofUpload, verifyUploadedImages } from "../middleware/upload.js";
import { createOrder, lookupOrder } from "../controllers/orderController.js";

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: "Too many order attempts. Please try again in 15 minutes.",
});

const lookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many order lookups. Please try again in 15 minutes.",
});

router.post("/lookup", lookupLimiter, asyncHandler(lookupOrder));

router.post(
  "/",
  orderLimiter,
  proofUpload.single("payment_proof"),
  verifyUploadedImages,
  asyncHandler(createOrder)
);

export default router;
