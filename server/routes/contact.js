import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import rateLimit from "../middleware/rateLimit.js";
import { createContactMessage } from "../controllers/contactController.js";

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many messages from this connection. Please call or WhatsApp the clinic.",
});

router.post("/", contactLimiter, asyncHandler(createContactMessage));

export default router;
