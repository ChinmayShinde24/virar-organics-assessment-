import { Router } from "express";
import { getStats } from "../controller/dashboard.controller.js";
import { protect } from "../middleware/protact.js";
import { isAdminOrSales } from "../middleware/isAdminOrSales.js";

const router = Router();

router.get("/stats", protect, isAdminOrSales, getStats);

export default router;
