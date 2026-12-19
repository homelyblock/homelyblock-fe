import { z } from "zod";
import { INDIAN_MOBILE_PATTERN, INDIAN_PHONE_MESSAGE } from "./indian-phone.ts";

export const indianMobileSchema = z
  .string()
  .trim()
  .regex(INDIAN_MOBILE_PATTERN, INDIAN_PHONE_MESSAGE);

export const optionalIndianMobileSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .pipe(z.union([indianMobileSchema, z.undefined()]));
