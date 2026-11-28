import mongoose from "mongoose";
import Product from "../models/Product.js";

/**
 * Atomically reserve stock for a variant.
 * Uses conditional update so two buyers of the last unit cannot both succeed.
 */
export const reserveVariantStock = async (productId, variantId, quantity) => {
  return Product.findOneAndUpdate(
    {
      _id: productId,
      isActive: true,
      variants: {
        $elemMatch: {
          _id: variantId,
          stock: { $gte: quantity },
        },
      },
    },
    {
      $inc: { "variants.$[variant].stock": -quantity },
    },
    {
      new: true,
      arrayFilters: [{ "variant._id": new mongoose.Types.ObjectId(variantId) }],
    }
  );
};

export const restoreVariantStock = async (productId, variantId, quantity) => {
  return Product.findOneAndUpdate(
    {
      _id: productId,
      "variants._id": variantId,
    },
    {
      $inc: { "variants.$[variant].stock": quantity },
    },
    {
      new: true,
      arrayFilters: [{ "variant._id": new mongoose.Types.ObjectId(variantId) }],
    }
  );
};
