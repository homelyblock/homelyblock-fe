import { z } from "zod";
import { indianMobileSchema } from "../../lib/indian-mobile-schema.ts";

export const expectedVisitorSchema = z.object({
  visitorName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  visitorPhone: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .pipe(indianMobileSchema),
  purpose: z.string().trim().min(1, "Purpose is required").max(200),
  expectedAt: z.string().min(1, "Expected date/time is required"),
  vehicleNumber: z.string().trim().max(32).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const walkInVisitorSchema = z.object({
  unitId: z
    .string()
    .trim()
    .min(1, "Select a unit")
    .uuid("Select a unit"),
  visitorName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  visitorPhone: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .pipe(indianMobileSchema),
  purpose: z.string().trim().min(1, "Purpose is required").max(200),
  expectedAt: z.string().optional().or(z.literal("")),
  vehicleNumber: z.string().trim().max(32).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});
