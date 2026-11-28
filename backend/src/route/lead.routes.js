import { Router } from "express";
import {
  addLeadNote,
  createLead,
  getLeads,
  getMyLeads,
  updateLeadStatus,
} from "../controller/lead.controller.js";
import { protect } from "../middleware/protact.js";
import { isAdminOrSales } from "../middleware/isAdminOrSales.js";

const router = Router();

router.post("/", protect, createLead);
router.get("/me", protect, getMyLeads);
router.get("/", protect, isAdminOrSales, getLeads);
router.patch("/:id/status", protect, isAdminOrSales, updateLeadStatus);
router.post("/:id/notes", protect, isAdminOrSales, addLeadNote);

export default router;
