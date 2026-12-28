import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import { listServices, getService } from "../controllers/serviceController.js";

const router = Router();

router.get("/", asyncHandler(listServices));
router.get("/:slug", asyncHandler(getService));

export default router;
