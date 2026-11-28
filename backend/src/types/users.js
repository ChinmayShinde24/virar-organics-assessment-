import { z } from "zod";

export const addressSchema = z.object({
  line1: z.string().trim().min(1, "Address line 1 is required"),
  line2: z.string().trim().min(1, "Address line 2 is required"),
  line3: z.string().trim().optional(),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1, "State is required"),
  pincode: z.string().trim().min(1, "Pincode is required"),
});

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Name must be more than 2 characters")
    .regex(/^[A-Za-z]/, "Name cannot start with a special character or number"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
  password: z.string().min(6, "Password must be more than 5 characters"),
  address: addressSchema.optional(),
});

export const loginUserSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const createAdminSchema = createUserSchema.extend({
  adminSecret: z.string().min(1, "Admin secret is required"),
});

export const createSalesSchema = createUserSchema.extend({
  adminSecret: z.string().min(1, "Admin secret is required"),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Name must be more than 2 characters")
    .regex(/^[A-Za-z]/, "Name cannot start with a special character or number")
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email")
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Phone must be exactly 10 digits")
    .optional(),
  address: z
    .union([addressSchema, z.string()])
    .optional()
    .transform((value, ctx) => {
      if (value === undefined) return undefined;
      if (typeof value !== "string") return value;

      try {
        const parsed = JSON.parse(value);
        const result = addressSchema.safeParse(parsed);

        if (!result.success) {
          result.error.issues.forEach((issue) => ctx.addIssue(issue));
          return z.NEVER;
        }

        return result.data;
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Address must be a valid JSON object",
        });
        return z.NEVER;
      }
    }),
});
