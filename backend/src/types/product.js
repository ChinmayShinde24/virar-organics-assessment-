import { z } from "zod";

const quantityUnits = ["g", "kg", "ml", "l", "pcs", "pack"];

export const mongoIdSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid product id"),
});

export const getProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .optional(),
  search: z.string().trim().optional(),
});

export const quantitySchema = z.object({
  value: z.coerce.number().positive("Quantity value must be greater than 0"),
  unit: z.enum(quantityUnits, {
    message: "Unit must be one of: g, kg, ml, l, pcs, pack",
  }),
});

export const variantSchema = z.object({
  sku: z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((value) => value.toUpperCase()),
  quantity: quantitySchema,
  price: z.coerce
    .number()
    .int("Price must be an integer in paise")
    .min(0, "Price cannot be negative"),
  stock: z.coerce
    .number()
    .int("Stock must be an integer")
    .min(0, "Stock cannot be negative")
    .default(0),
});

const uniqueVariantSkus = (data) => {
  if (!data.variants) return true;
  const skus = data.variants.map((variant) => variant.sku);
  return new Set(skus).size === skus.length;
};

const productBaseSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters"),
  description: z.string().trim().optional().default(""),
  category: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid category id"),
  isActive: z
    .union([z.boolean(), z.literal("true"), z.literal("false")])
    .optional()
    .transform((value) => {
      if (value === undefined) return true;
      if (typeof value === "boolean") return value;
      return value === "true";
    }),
  variants: z
    .union([z.array(variantSchema), z.string()])
    .transform((value, ctx) => {
      if (Array.isArray(value)) return value;

      try {
        const parsed = JSON.parse(value);
        const result = z.array(variantSchema).min(1).safeParse(parsed);

        if (!result.success) {
          result.error.issues.forEach((issue) => ctx.addIssue(issue));
          return z.NEVER;
        }

        return result.data;
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Variants must be a valid JSON array",
        });
        return z.NEVER;
      }
    })
    .pipe(z.array(variantSchema).min(1, "Product must have at least one variant")),
});

export const createProductSchema = productBaseSchema.refine(uniqueVariantSkus, {
  message: "Duplicate SKUs are not allowed",
  path: ["variants"],
});

export const updateProductSchema = productBaseSchema
  .partial()
  .refine(uniqueVariantSkus, {
    message: "Duplicate SKUs are not allowed",
    path: ["variants"],
  });
