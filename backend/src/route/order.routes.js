import { Router } from "express";
import {
  cancelOrder,
  checkout,
  getAllOrders,
  getMyOrders,
  placeCodOrder,
  razorpayWebhook,
  updateOrderStatus,
  updatePaymentStatus,
  verifyPayment,
} from "../controller/order.controller.js";
import { protect } from "../middleware/protact.js";
import { isAdmin } from "../middleware/isAdmin.js";

const router = Router();

router.post("/webhook", razorpayWebhook);

router.get("/", protect, getMyOrders);
router.get("/admin", protect, isAdmin, getAllOrders);
router.patch("/:id/status", protect, isAdmin, updateOrderStatus);
router.patch("/:id/payment-status", protect, isAdmin, updatePaymentStatus);
router.post("/:id/cancel", protect, cancelOrder);

router.post("/checkout", protect, checkout);
router.post("/verify", protect, verifyPayment);
router.post("/cod", protect, placeCodOrder);

export default router;
