import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import { listProducts, getProduct } from "../controllers/productController.js";

const router = Router();

router.get("/", asyncHandler(listProducts));
router.get("/:slug", asyncHandler(getProduct));

export default router;
