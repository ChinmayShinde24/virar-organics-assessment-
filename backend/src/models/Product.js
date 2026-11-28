import mongoose from "mongoose";

const QUANTITY_UNITS = ["g", "kg", "ml", "l", "pcs", "pack"];

const quantitySchema = new mongoose.Schema(
  {
    value: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => typeof value === "number" && value > 0,
        message: "Quantity value must be greater than 0",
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
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema({
  sku: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
  },
  quantity: {
    type: quantitySchema,
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: [0, "Price cannot be negative"],
    validate: {
      validator: Number.isInteger,
      message: "Price must be an integer in paise",
    },
  },
  stock: {
    type: Number,
    required: true,
    min: [0, "Stock cannot be negative"],
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: "Stock must be an integer",
    },
  },
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    images: {
      type: [String],
      default: [],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    variants: {
      type: [variantSchema],
      required: true,
      validate: [
        {
          validator: (variants) =>
            Array.isArray(variants) && variants.length >= 1,
          message: "Product must have at least one variant",
        },
        {
          validator: (variants) => {
            const skus = variants.map((variant) => variant.sku);
            return new Set(skus).size === skus.length;
          },
          message: "Duplicate SKUs are not allowed within the same product",
        },
      ],
    },
  },
  { timestamps: true }
);

productSchema.index({ "variants.sku": 1 }, { unique: true });

const Product = mongoose.model("Product", productSchema);

export default Product;
