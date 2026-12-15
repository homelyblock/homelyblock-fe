import { z } from "zod";
import { INDIAN_PHONE_MESSAGE, INDIAN_PHONE_PATTERN } from "../../lib/indian-phone.ts";

const phoneSchema = z
  .string()
  .trim()
  .min(10, INDIAN_PHONE_MESSAGE)
  .max(20, "Phone number is too long")
  .regex(INDIAN_PHONE_PATTERN, INDIAN_PHONE_MESSAGE);

export const serviceFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  providerKind: z.enum(["VENDOR", "HOUSEHOLD_STAFF"]).default("VENDOR"),
  category: z.enum([
    "PLUMBING",
    "ELECTRICAL",
    "CARPENTRY",
    "HOUSEKEEPING",
    "PEST_CONTROL",
    "INTERNET_CABLE",
    "APPLIANCE_REPAIR",
    "OTHER",
    "COOK",
    "MAID",
    "DRIVER",
    "MILK_DELIVERY",
    "NEWSPAPER",
    "OTHER_DOMESTIC",
  ]),
  description: z.string().trim().max(1000, "Description is too long").optional(),
  contactPerson: z
    .string()
    .trim()
    .max(120, "Contact person is too long")
    .optional(),
  phone: phoneSchema,
  whatsappNumber: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || phoneSchema.safeParse(value).success,
      "Enter a valid WhatsApp number",
    ),
  address: z.string().trim().max(300, "Address is too long").optional(),
  currentAddress: z.string().trim().max(500, "Address is too long").optional(),
  permanentAddress: z.string().trim().max(500, "Address is too long").optional(),
  emergencyContactName: z
    .string()
    .trim()
    .max(120, "Emergency contact name is too long")
    .optional(),
  emergencyContactPhone: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || phoneSchema.safeParse(value).success,
      "Enter a valid emergency contact phone",
    ),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

export const scheduleWindowSchema = z.object({
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export const regularAccessFormSchema = z
  .object({
    serviceProviderId: z.string().uuid(),
    unitId: z.string().uuid(),
    validFrom: z.string().min(1),
    validTo: z.string().min(1),
    purpose: z.string().trim().max(300).optional(),
    schedule: z.array(scheduleWindowSchema).min(1),
  })
  .superRefine((value, ctx) => {
    for (const [index, window] of value.schedule.entries()) {
      if (window.startTime >= window.endTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End time must be after start time",
          path: ["schedule", index, "endTime"],
        });
      }
    }
  });

export type RegularAccessFormValues = z.infer<typeof regularAccessFormSchema>;
