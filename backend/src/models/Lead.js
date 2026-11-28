import mongoose from "mongoose";

const LEAD_STATUSES = ["new", "contacted", "converted", "lost"];

const leadItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: String,
      required: true,
      trim: true,
      minlength: [1, "Quantity is required"],
    },
  },
  { _id: false }
);

const leadNoteSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: [1, "Note text is required"],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [leadItemSchema],
      required: true,
      validate: {
        validator: (items) => Array.isArray(items) && items.length >= 1,
        message: "At least one product is required",
      },
    },
    message: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: LEAD_STATUSES,
        message: "Status must be one of: new, contacted, converted, lost",
      },
      default: "new",
      index: true,
    },
    notes: {
      type: [leadNoteSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const Lead = mongoose.model("Lead", leadSchema);

export default Lead;
export { LEAD_STATUSES };
