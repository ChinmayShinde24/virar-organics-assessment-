import { Router } from "express";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controller/category.controller.js";
import { protect } from "../middleware/protact.js";
import { isAdmin } from "../middleware/isAdmin.js";

const router = Router();

router.get("/", getCategories);
router.post("/", protect, isAdmin, createCategory);
router.put("/:id", protect, isAdmin, updateCategory);
router.delete("/:id", protect, isAdmin, deleteCategory);

export default router;
