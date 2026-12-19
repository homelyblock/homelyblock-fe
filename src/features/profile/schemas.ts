import { z } from "zod";
import { indianMobileSchema } from "../../lib/indian-mobile-schema.ts";

export const profileFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null))
    .pipe(z.union([indianMobileSchema, z.null()])),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
