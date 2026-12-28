import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import { listPosts, getPost } from "../controllers/postController.js";

const router = Router();

router.get("/", asyncHandler(listPosts));
router.get("/:slug", asyncHandler(getPost));

export default router;
