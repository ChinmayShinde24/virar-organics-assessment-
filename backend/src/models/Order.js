import mongoose from "mongoose";

const QUANTITY_UNITS = ["g", "kg", "ml", "l", "pcs", "pack"];
const PAYMENT_MODES = ["cod", "upi", "netbanking", "card", "other"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];
const ORDER_STATUSES = ["placed", "shipped", "delivered", "cancelled"];

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    productName: {
      type: String,
      trim: true,
      default: "",
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },
    unit: {
      type: String,
      required: true,
      enum: {
        values: QUANTITY_UNITS,
        message: "Unit must be one of: g, kg, ml, l, pcs, pack",
      },
    },
    price: {
      type: Number,
      required: true,
      min: [0, "Price cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Price must be an integer",
      },
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    cartId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cart",
      required: true,
    },
    // Snapshot of cart lines at checkout — used to restore stock on cancel
    items: {
      type: [orderItemSchema],
      default: [],
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, "Total price cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Total price must be an integer",
      },
    },
    paymentMode: {
      type: String,
      enum: {
        values: PAYMENT_MODES,
        message: "Payment mode must be one of: cod, upi, netbanking, card, other",
      },
      required: false,
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: {
        values: PAYMENT_STATUSES,
        message: "Payment status must be one of: pending, paid, failed, refunded",
      },
      default: "pending",
      index: true,
    },
    orderStatus: {
      type: String,
      required: true,
      enum: {
        values: ORDER_STATUSES,
        message: "Order status must be one of: placed, shipped, delivered, cancelled",
      },
      default: "placed",
      index: true,
    },
    stockRestored: {
      type: Boolean,
      default: false,
    },
    // Omit these until set — do not default to null (unique index treats null as a key)
    razorpayOrderId: {
      type: String,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
    },
    razorpaySignature: {
      type: String,
      trim: true,
    },
    razorpayRefundId: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Unique only when a real id string exists (many unpaid orders have no payment id yet)
orderSchema.index(
  { razorpayOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayOrderId: { $type: "string" } },
  }
);
orderSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayPaymentId: { $type: "string" } },
  }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
export { PAYMENT_MODES, PAYMENT_STATUSES, ORDER_STATUSES };
