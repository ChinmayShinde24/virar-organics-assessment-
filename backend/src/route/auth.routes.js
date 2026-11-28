import { Router } from "express";
import {
  createAccount,
  createAdmin,
  createSalesExecutive,
  login,
  getMe,
  updateProfile,
  logout,
} from "../controller/user.controller.js";
import { protect } from "../middleware/protact.js";

const router = Router();

router.post("/register", createAccount);
router.post("/create-admin", createAdmin);
router.post("/create-sales", createSalesExecutive);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

export default router;
