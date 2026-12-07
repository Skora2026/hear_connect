import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import { getSettings } from "../controllers/settingsController.js";

const router = Router();

router.get("/", asyncHandler(getSettings));

export default router;
