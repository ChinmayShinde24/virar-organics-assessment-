import { z } from "zod";

const paymentModes = ["cod", "upi", "netbanking", "card", "other"];
const paymentStatuses = ["pending", "paid", "failed", "refunded"];
const orderStatuses = ["placed", "shipped", "delivered", "cancelled"];

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid id");

const quantityUnits = ["g", "kg", "ml", "l", "pcs", "pack"];

export const orderItemSchema = z.object({
  productId: objectId,
  variantId: objectId,
  sku: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1),
  unit: z.enum(quantityUnits),
  price: z.coerce.number().int().min(0),
});

export const orderSchema = z.object({
  userId: objectId,
  cartId: objectId,
  items: z.array(orderItemSchema).default([]),
  totalPrice: z.coerce
    .number()
    .int("Total price must be an integer")
    .min(0, "Total price cannot be negative"),
  paymentMode: z.enum(paymentModes).nullable().optional(),
  paymentStatus: z.enum(paymentStatuses).default("pending"),
  orderStatus: z.enum(orderStatuses).default("placed"),
  stockRestored: z.boolean().optional().default(false),
  razorpayOrderId: z.string().trim().nullable().optional(),
  razorpayPaymentId: z.string().trim().nullable().optional(),
  razorpaySignature: z.string().trim().nullable().optional(),
  razorpayRefundId: z.string().trim().nullable().optional(),
});

export const verifyPaymentSchema = z.object({
  orderId: objectId,
  razorpayOrderId: z.string().trim().min(1, "Razorpay order id is required"),
  razorpayPaymentId: z.string().trim().min(1, "Razorpay payment id is required"),
  razorpaySignature: z.string().trim().min(1, "Razorpay signature is required"),
  paymentMode: z.enum(paymentModes).optional(),
});

export const orderIdParamSchema = z.object({
  id: objectId,
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(orderStatuses, {
    message: "Order status must be one of: placed, shipped, delivered, cancelled",
  }),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(paymentStatuses, {
    message: "Payment status must be one of: pending, paid, failed, refunded",
  }),
});
