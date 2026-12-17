import { z } from "zod";

export const treatmentPlanSchema = z.object({
  total_cost: z.number().optional().default(0),
  price: z.number({ invalid_type_error: "Enter the price." }).min(0, "Price can't be negative.").optional().default(0),
  discount: z.number({ invalid_type_error: "Enter 0 for no discount." }).int().min(0, "Discount can't be negative.").optional().default(0),
  notes: z
    .array(
      z.object({
        note: z.string({ required_error: "Note is required." }).min(1, {
          required_error: "Note must contain at least 1 character(s).",
        }),
      }),
    )
    .min(1, { message: "Atleast 1 note is required." }),
  affected_tooths: z
    .array(
      z.object({
        tooth: z.coerce
          .string({ required_error: "required*" })
          .min(1, { message: "required*" }),
        color: z
          .string({ required_error: "required*" })
          .min(1, { message: "required*" }),
      }),
    )
    .optional()
    .default([]),
  radiographic_diagnosis: z.array(
    z.string({ required_error: "Radiographic Diagnosis is required." }),
  ),
});

export const treatmentPlanEditSchema = z.object({
  total_cost: z.number().optional().default(0),
  price: z.number({ invalid_type_error: "Enter the price." }).min(0, "Price can't be negative.").optional().default(0),
  discount: z.number({ invalid_type_error: "Enter 0 for no discount." }).int().min(0, "Discount can't be negative.").optional().default(0),
  notes: z
    .array(
      z.object({
        note: z.string({ required_error: "Note is required." }).min(1, {
          required_error: "Note must contain at least 1 character(s).",
        }),
      }),
    )
    .min(1, { message: "Atleast 1 note is required." }),
  affected_tooths: z
    .array(
      z.object({
        tooth: z.coerce
          .string({ required_error: "required*" })
          .min(1, { message: "required*" }),
        color: z
          .string({ required_error: "required*" })
          .min(1, { message: "required*" }),
      }),
    )
    .optional()
    .default([]),
});
