import { z } from "zod";

const quantityUnits = ["g", "kg", "ml", "l", "pcs", "pack"];

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid id");

export const cartItemSchema = z.object({
  productId: objectId,
  variantId: objectId,
  sku: z
    .string()
    .trim()
    .min(1, "SKU is required")
    .transform((value) => value.toUpperCase()),
  quantity: z.coerce
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1"),
  unit: z.enum(quantityUnits, {
    message: "Unit must be one of: g, kg, ml, l, pcs, pack",
  }),
  price: z.coerce
    .number()
    .int("Price must be an integer")
    .min(0, "Price cannot be negative"),
});

export const cartSchema = z.object({
  userId: objectId,
  items: z.array(cartItemSchema).default([]),
  totalPrice: z.coerce
    .number()
    .int("Total price must be an integer")
    .min(0, "Total price cannot be negative")
    .default(0),
});

export const addToCartSchema = z.object({
  productId: objectId,
  variantId: objectId,
  quantity: z.coerce
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1")
    .default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1"),
});

export const decrementCartItemSchema = z.object({
  productId: objectId,
  variantId: objectId,
  quantity: z.coerce
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1")
    .default(1),
});

export const cartVariantIdSchema = z.object({
  variantId: objectId,
});
