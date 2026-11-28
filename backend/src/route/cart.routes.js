import { Router } from "express";
import {
  addToCart,
  decrementCartItem,
  getCart,
} from "../controller/cart.controller.js";
import { protect } from "../middleware/protact.js";

const router = Router();

router.get("/", protect, getCart);
router.post("/items", protect, addToCart);
router.post("/items/decrement", protect, decrementCartItem);

export default router;
