import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import razorpay, { razorpayConfig } from "../../config/razorpay.js";
import {
  orderIdParamSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
  verifyPaymentSchema,
} from "../types/order.js";
import {
  clearUserCart,
  fetchRazorpayPaymentMode,
  mapRazorpayMethod,
  markOrderPaid,
  refundOrderPayment,
  restoreOrderStock,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "../helpers/orderPayment.js";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

const snapshotCartItems = async (cart) => {
  const items = cart?.items || [];
  if (!items.length) return [];

  const productIds = [
    ...new Set(items.map((item) => String(item.productId)).filter(Boolean)),
  ];
  const products = await Product.find({ _id: { $in: productIds } })
    .select("_id name")
    .lean();
  const nameById = Object.fromEntries(
    products.map((product) => [String(product._id), product.name])
  );

  return items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    sku: item.sku,
    productName: nameById[String(item.productId)] || "",
    quantity: item.quantity,
    unit: item.unit,
    price: item.price,
  }));
};

const attachProductNames = async (orders = []) => {
  const missingIds = [
    ...new Set(
      orders.flatMap((order) =>
        (order.items || [])
          .filter((item) => item.productId && !item.productName)
          .map((item) => String(item.productId))
      )
    ),
  ];

  if (!missingIds.length) return orders;

  const products = await Product.find({ _id: { $in: missingIds } })
    .select("_id name")
    .lean();
  const nameById = Object.fromEntries(
    products.map((product) => [String(product._id), product.name])
  );

  return orders.map((order) => ({
    ...order,
    items: (order.items || []).map((item) => ({
      ...item,
      productName:
        item.productName || nameById[String(item.productId)] || item.sku || "",
    })),
  }));
};

export const getMyOrders = async (req, res) => {
  try {
    // Always scope to the authenticated user — never trust client-sent userId
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const rawOrders = await Order.find({ userId })
      .sort({ createdAt: -1 })
      .select("-razorpaySignature -__v")
      .lean();

    const orders = await attachProductNames(rawOrders);

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("userId", "name email phone")
      .select("-razorpaySignature -__v")
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch all orders",
      error: error.message,
    });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const order = await Order.findOne({
      _id: params.data.id,
      userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus === "cancelled") {
      return res.status(200).json({
        success: true,
        message: "Order is already cancelled",
        order,
      });
    }

    // Customer can cancel only before shipping
    if (order.orderStatus !== "placed") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order while status is "${order.orderStatus}"`,
      });
    }

    try {
      await refundOrderPayment(order);
    } catch (refundError) {
      return res.status(502).json({
        success: false,
        message: "Refund failed. Order was not cancelled.",
        error: refundError?.error?.description || refundError.message,
      });
    }

    await restoreOrderStock(order);
    order.orderStatus = "cancelled";
    await order.save();

    return res.status(200).json({
      success: true,
      message:
        order.paymentStatus === "refunded"
          ? "Order cancelled. Refund initiated and will be credited in 3 working days."
          : "Order cancelled successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
      error: error.message,
    });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const body = updateOrderStatusSchema.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(body.error),
      });
    }

    const existing = await Order.findById(params.data.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (
      body.data.orderStatus === "cancelled" &&
      existing.orderStatus !== "cancelled"
    ) {
      try {
        await refundOrderPayment(existing);
      } catch (refundError) {
        return res.status(502).json({
          success: false,
          message: "Refund failed. Order status was not updated.",
          error: refundError?.error?.description || refundError.message,
        });
      }
      await restoreOrderStock(existing);
    }

    existing.orderStatus = body.data.orderStatus;
    await existing.save();

    const order = existing.toObject();
    delete order.razorpaySignature;
    delete order.__v;

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: error.message,
    });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const params = orderIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(params.error),
      });
    }

    const body = updatePaymentStatusSchema.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(body.error),
      });
    }

    const existing = await Order.findById(params.data.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Only COD is manually updated by admin (online modes come from Razorpay)
    if (existing.paymentMode !== "cod") {
      return res.status(400).json({
        success: false,
        message: "Payment status can only be updated for COD orders",
      });
    }

    if (
      body.data.paymentStatus === "paid" &&
      existing.paymentStatus === "paid"
    ) {
      return res.status(200).json({
        success: true,
        message: "Payment already marked as paid",
        order: existing,
      });
    }

    const order = await Order.findByIdAndUpdate(
      params.data.id,
      { $set: { paymentStatus: body.data.paymentStatus } },
      { new: true }
    ).select("-razorpaySignature -__v");

    return res.status(200).json({
      success: true,
      message: "Payment status updated",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update payment status",
      error: error.message,
    });
  }
};

export const checkout = async (req, res) => {
  try {
    const userId = req.user._id;
    const cart = await Cart.findOne({ userId });

    if (!cart || !cart.items?.length) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    if (!Number.isInteger(cart.totalPrice) || cart.totalPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid cart total",
      });
    }

    const order = await Order.create({
      userId,
      cartId: cart._id,
      items: await snapshotCartItems(cart),
      totalPrice: cart.totalPrice,
      paymentStatus: "pending",
      orderStatus: "placed",
      stockRestored: false,
    });

    const amountPaise = cart.totalPrice * 100;

    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: razorpayConfig.currency,
      receipt: String(order._id),
    });

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    return res.status(200).json({
      success: true,
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: amountPaise,
      currency: razorpayConfig.currency,
      keyId: razorpayConfig.keyId,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to start checkout",
      error: error.message,
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const parsed = verifyPaymentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const {
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      paymentMode,
    } = parsed.data;

    const order = await Order.findOne({
      _id: orderId,
      userId: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
      return res.status(400).json({
        success: false,
        message: "Razorpay order mismatch",
      });
    }

    const valid = verifyCheckoutSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );

    if (!valid) {
      if (order.paymentStatus === "pending") {
        order.paymentStatus = "failed";
        await order.save();
      }

      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Checkout handler does not send method — fetch it from Razorpay
    const resolvedMode =
      paymentMode || (await fetchRazorpayPaymentMode(razorpayPaymentId));

    const result = await markOrderPaid(order, {
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
      paymentMode: resolvedMode,
    });

    return res.status(200).json({
      success: true,
      alreadyPaid: result.alreadyPaid,
      message: result.alreadyPaid
        ? "Order already marked as paid"
        : "Payment verified",
      order: result.order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to verify payment",
      error: error.message,
    });
  }
};

export const placeCodOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const cart = await Cart.findOne({ userId });

    if (!cart || !cart.items?.length) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const order = await Order.create({
      userId,
      cartId: cart._id,
      items: await snapshotCartItems(cart),
      totalPrice: cart.totalPrice,
      paymentMode: "cod",
      paymentStatus: "pending",
      orderStatus: "placed",
      stockRestored: false,
    });

    await clearUserCart(userId);

    return res.status(201).json({
      success: true,
      message: "COD order placed",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to place COD order",
      error: error.message,
    });
  }
};

export const razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const rawBody = req.rawBody;

    if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    const event = req.body?.event;
    const payload = req.body?.payload;

    if (event === "payment.captured" || event === "order.paid") {
      const paymentEntity = payload?.payment?.entity;
      const orderEntity = payload?.order?.entity;

      const razorpayOrderId =
        paymentEntity?.order_id || orderEntity?.id || null;
      const razorpayPaymentId = paymentEntity?.id || null;
      const paymentMode = mapRazorpayMethod(paymentEntity?.method);

      if (razorpayOrderId) {
        const order = await Order.findOne({ razorpayOrderId });

        if (order) {
          await markOrderPaid(order, {
            paymentId: razorpayPaymentId,
            paymentMode,
          });
        }
      }
    }

    // Always 200 after valid signature so Razorpay stops retrying
    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(200).json({
      success: true,
      message: "Webhook received",
    });
  }
};
