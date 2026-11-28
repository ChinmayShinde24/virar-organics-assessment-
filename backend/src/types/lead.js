import { z } from "zod";

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid id");

export const createLeadSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectId,
        quantity: z
          .string()
          .trim()
          .min(1, "Quantity is required for each product"),
      })
    )
    .min(1, "Select at least one product"),
  message: z.string().trim().optional().default(""),
});

export const leadIdParamSchema = z.object({
  id: objectId,
});

export const updateLeadStatusSchema = z.object({
  status: z.enum(["new", "contacted", "converted", "lost"], {
    message: "Status must be one of: new, contacted, converted, lost",
  }),
});

export const addLeadNoteSchema = z
  .object({
    text: z.string().trim().min(1, "Note text is required"),
    followUpRequired: z.boolean().optional().default(false),
    followUpDate: z.string().trim().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.followUpRequired) return;

    if (!data.followUpDate) {
      ctx.addIssue({
        code: "custom",
        message: "Follow-up date is required when follow-up is needed",
        path: ["followUpDate"],
      });
      return;
    }

    const parsed = new Date(data.followUpDate);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: "custom",
        message: "Follow-up date must be a valid date",
        path: ["followUpDate"],
      });
    }
  });
