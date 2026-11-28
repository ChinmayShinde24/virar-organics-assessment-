import { z } from "zod";

export const mongoIdSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid category id"),
});

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .transform((value) => value.replace(/\s+/g, " ").trim()),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^$|^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase letters, numbers, and hyphens only"
    )
    .optional()
    .default(""),
  description: z.string().trim().optional().default(""),
  isActive: z
    .union([z.boolean(), z.literal("true"), z.literal("false")])
    .optional()
    .transform((value) => {
      if (value === undefined) return true;
      if (typeof value === "boolean") return value;
      return value === "true";
    }),
});

export const updateCategorySchema = createCategorySchema.partial();
