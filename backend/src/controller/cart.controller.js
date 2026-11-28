import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import {
  addToCartSchema,
  decrementCartItemSchema,
} from "../types/cart.js";
import {
  reserveVariantStock,
  restoreVariantStock,
} from "../helpers/cart.js";

const NO_STOCK_MESSAGE = "No stock available";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

const calcTotalPrice = (items = []) =>
  items.reduce((sum, item) => sum + Number(item.price || 0), 0);

const findVariant = (product, variantId) =>
  product.variants.find(
    (variant) => String(variant._id) === String(variantId)
  );

const stockPayload = (remainingStock) => ({
  remainingStock,
  stockAvailable: remainingStock > 0,
  warning: remainingStock === 0 ? NO_STOCK_MESSAGE : null,
});

export const addToCart = async (req, res) => {
  let reserved = false;
  let reservedQty = 0;

  try {
    const parsed = addToCartSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { productId, variantId, quantity } = parsed.data;
    const userId = req.user._id;

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or inactive",
      });
    }

    const variant = findVariant(product, variantId);

    if (!variant) {
      return res.status(404).json({
        success: false,
        message: "Variant not found for this product",
      });
    }

    // Backend stock gate: refuse when requested qty exceeds remaining stock
    if (variant.stock < quantity || variant.stock === 0) {
      return res.status(409).json({
        success: false,
        message: NO_STOCK_MESSAGE,
        ...stockPayload(variant.stock),
      });
    }

    // Race-safe stock deduction: only succeeds if stock >= quantity
    const updatedProduct = await reserveVariantStock(
      productId,
      variantId,
      quantity
    );

    if (!updatedProduct) {
      return res.status(409).json({
        success: false,
        message: NO_STOCK_MESSAGE,
        ...stockPayload(0),
      });
    }

    reserved = true;
    reservedQty = quantity;

    const reservedVariant = findVariant(updatedProduct, variantId);
    const remainingStock = reservedVariant.stock;
    const unitPrice = reservedVariant.price;
    const unit = reservedVariant.quantity.unit;
    const sku = reservedVariant.sku;

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({
        userId,
        items: [],
        totalPrice: 0,
      });
    }

    const existingIndex = cart.items.findIndex(
      (item) =>
        String(item.variantId) === String(variantId) && item.sku === sku
    );

    if (existingIndex >= 0) {
      const existing = cart.items[existingIndex];
      existing.quantity += quantity;
      existing.price = unitPrice * existing.quantity;
      existing.unit = unit;
      existing.productId = productId;
    } else {
      cart.items.push({
        productId,
        variantId,
        sku,
        quantity,
        unit,
        price: unitPrice * quantity,
      });
    }

    cart.totalPrice = calcTotalPrice(cart.items);
    await cart.save();

    const payload = stockPayload(remainingStock);

    return res.status(200).json({
      success: true,
      message:
        remainingStock === 0
          ? NO_STOCK_MESSAGE
          : "Item added to cart",
      cart,
      ...payload,
    });
  } catch (error) {
    if (reserved && req.body?.productId && req.body?.variantId) {
      try {
        await restoreVariantStock(
          req.body.productId,
          req.body.variantId,
          reservedQty || Number(req.body.quantity) || 1
        );
      } catch {
        // ignore restore failure; log in real systems
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to add item to cart",
      error: error.message,
    });
  }
};

export const decrementCartItem = async (req, res) => {
  let restored = false;
  let restoreQty = 0;

  try {
    const parsed = decrementCartItemSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { productId, variantId, quantity } = parsed.data;
    const userId = req.user._id;

    const cart = await Cart.findOne({ userId });

    if (!cart || cart.items.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const existingIndex = cart.items.findIndex(
      (item) => String(item.variantId) === String(variantId)
    );

    if (existingIndex < 0) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    const existing = cart.items[existingIndex];
    const removeQty = Math.min(quantity, existing.quantity);

    // Never allow cart quantity below 0 — remove item at 0
    const nextQty = existing.quantity - removeQty;

    const product = await Product.findById(productId);
    const variant = product ? findVariant(product, variantId) : null;
    const unitPrice = variant?.price ?? Math.round(existing.price / existing.quantity);

    const updatedProduct = await restoreVariantStock(
      productId,
      variantId,
      removeQty
    );

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product or variant not found",
      });
    }

    restored = true;
    restoreQty = removeQty;

    const restoredVariant = findVariant(updatedProduct, variantId);
    const remainingStock = restoredVariant?.stock ?? 0;

    if (nextQty <= 0) {
      cart.items.splice(existingIndex, 1);
    } else {
      existing.quantity = nextQty;
      existing.price = unitPrice * nextQty;
    }

    cart.totalPrice = calcTotalPrice(cart.items);
    await cart.save();

    return res.status(200).json({
      success: true,
      message:
        nextQty <= 0 ? "Item removed from cart" : "Cart quantity updated",
      cart,
      ...stockPayload(remainingStock),
    });
  } catch (error) {
    // If stock was restored but cart save failed, re-reserve
    if (restored && req.body?.productId && req.body?.variantId) {
      try {
        await reserveVariantStock(
          req.body.productId,
          req.body.variantId,
          restoreQty || Number(req.body.quantity) || 1
        );
      } catch {
        // ignore
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update cart item",
      error: error.message,
    });
  }
};

const enrichCartItems = async (items = []) => {
  if (!items.length) return [];

  const productIds = [
    ...new Set(
      items
        .map((item) => item.productId)
        .filter(Boolean)
        .map((id) => String(id))
    ),
  ];

  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productById = Object.fromEntries(
    products.map((product) => [String(product._id), product])
  );

  return items.map((item) => {
    const product = productById[String(item.productId)];
    const variant = product
      ? findVariant(product, item.variantId)
      : null;

    return {
      productId: item.productId,
      variantId: item.variantId,
      sku: item.sku,
      quantity: item.quantity,
      unit: item.unit,
      price: item.price,
      unitPrice: variant?.price ?? Math.round(item.price / item.quantity),
      remainingStock: variant?.stock ?? 0,
      product: product
        ? {
            _id: product._id,
            name: product.name,
            image: product.images?.[0] || null,
            isActive: product.isActive,
          }
        : null,
      variant: variant
        ? {
            _id: variant._id,
            sku: variant.sku,
            quantity: variant.quantity,
            price: variant.price,
            stock: variant.stock,
          }
        : null,
    };
  });
};

export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id }).lean();

    if (!cart) {
      return res.status(200).json({
        success: true,
        cart: {
          userId: req.user._id,
          items: [],
          totalPrice: 0,
          itemCount: 0,
        },
      });
    }

    const items = await enrichCartItems(cart.items);

    return res.status(200).json({
      success: true,
      cart: {
        ...cart,
        items,
        itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cart",
      error: error.message,
    });
  }
};
