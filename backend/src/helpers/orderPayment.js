import crypto from "crypto";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import razorpay, { razorpayConfig } from "../../config/razorpay.js";
import { restoreVariantStock } from "./cart.js";

const calcCartTotal = (items = []) =>
  items.reduce((sum, item) => sum + Number(item.price || 0), 0);

/**
 * Full refund via Razorpay when online payment was captured.
 * COD / unpaid orders skip gateway refund.
 * Idempotent when already refunded or refund id exists.
 */
export const refundOrderPayment = async (order) => {
  if (!order) {
    return { refunded: false, skipped: true, order: null };
  }

  if (order.paymentStatus === "refunded" || order.razorpayRefundId) {
    return { refunded: true, skipped: true, order };
  }

  // COD or unpaid — no Razorpay money to return
  if (
    order.paymentMode === "cod" ||
    order.paymentStatus !== "paid" ||
    !order.razorpayPaymentId
  ) {
    return { refunded: false, skipped: true, order };
  }

  const refund = await razorpay.payments.refund(order.razorpayPaymentId, {
    speed: "normal",
    notes: {
      orderId: String(order._id),
      reason: "order_cancelled",
    },
    receipt: `cancel_${order._id}`,
  });

  order.razorpayRefundId = refund?.id || null;
  order.paymentStatus = "refunded";

  return { refunded: true, skipped: false, order, refund };
};

/**
 * Put reserved stock back on products when an order is cancelled.
 * Idempotent via order.stockRestored.
 */
export const restoreOrderStock = async (order) => {
  if (!order || order.stockRestored) {
    return order;
  }

  for (const item of order.items || []) {
    if (!item?.productId || !item?.variantId || !item?.quantity) continue;
    await restoreVariantStock(item.productId, item.variantId, item.quantity);
  }

  order.stockRestored = true;

  // If cart still holds these lines (unpaid checkout), remove them
  // so a later cart decrement doesn't restore stock twice.
  const cart = await Cart.findOne({ userId: order.userId });
  if (cart?.items?.length && order.items?.length) {
    const cancelledVariants = new Set(
      order.items.map((item) => String(item.variantId))
    );
    const remaining = cart.items.filter(
      (item) => !cancelledVariants.has(String(item.variantId))
    );

    if (remaining.length !== cart.items.length) {
      cart.items = remaining;
      cart.totalPrice = calcCartTotal(remaining);
      await cart.save();
    }
  }

  return order;
};

/** Map Razorpay payment.method → our paymentMode enum */
export const mapRazorpayMethod = (method) => {
  if (!method) return "other";
  const normalized = String(method).toLowerCase();
  if (normalized === "upi") return "upi";
  if (normalized === "netbanking") return "netbanking";
  if (normalized === "card") return "card";
  if (normalized === "cod") return "cod";
  return "other";
};

export const fetchRazorpayPaymentMode = async (razorpayPaymentId) => {
  if (!razorpayPaymentId) return "other";

  try {
    const payment = await razorpay.payments.fetch(razorpayPaymentId);
    return mapRazorpayMethod(payment?.method);
  } catch {
    return "other";
  }
};

export const verifyCheckoutSignature = (
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
) => {
  const expected = crypto
    .createHmac("sha256", razorpayConfig.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  return expected === razorpaySignature;
};

export const verifyWebhookSignature = (rawBody, signature) => {
  if (!razorpayConfig.webhookSecret || !signature) return false;

  const expected = crypto
    .createHmac("sha256", razorpayConfig.webhookSecret)
    .update(rawBody)
    .digest("hex");

  return expected === signature;
};

/**
 * Idempotent paid transition.
 * If already paid → no-op (no second cart clear).
 */
export const markOrderPaid = async (
  order,
  { paymentId, signature, paymentMode } = {}
) => {
  if (!order) {
    return { alreadyPaid: false, order: null };
  }

  if (order.paymentStatus === "paid") {
    return { alreadyPaid: true, order };
  }

  const updated = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: { $ne: "paid" },
    },
    {
      $set: {
        paymentStatus: "paid",
        ...(paymentId ? { razorpayPaymentId: paymentId } : {}),
        ...(signature ? { razorpaySignature: signature } : {}),
        ...(paymentMode ? { paymentMode } : {}),
      },
    },
    { new: true }
  );

  // Another request already marked it paid
  if (!updated) {
    const current = await Order.findById(order._id);
    return { alreadyPaid: true, order: current };
  }

  await Cart.findOneAndUpdate(
    { userId: updated.userId },
    { $set: { items: [], totalPrice: 0 } }
  );

  return { alreadyPaid: false, order: updated };
};

export const clearUserCart = async (userId) => {
  return Cart.findOneAndUpdate(
    { userId },
    { $set: { items: [], totalPrice: 0 } },
    { new: true }
  );
};
