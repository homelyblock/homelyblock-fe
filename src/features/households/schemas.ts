import { z } from "zod";
import { indianMobileSchema } from "../../lib/indian-mobile-schema.ts";

export const householdMemberFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  relationship: z.enum([
    "SPOUSE",
    "CHILD",
    "PARENT",
    "SIBLING",
    "RELATIVE",
    "OTHER",
  ]),
  phone: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .pipe(indianMobileSchema),
  email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .pipe(
      z.union([z.string().email("Enter a valid email address"), z.undefined()]),
    ),
});

export type HouseholdMemberFormValues = z.infer<
  typeof householdMemberFormSchema
>;

export function filterOccupancyByQuery<
  T extends { displayName: string; email: string | null },
>(items: T[], query: string): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter(
    (item) =>
      item.displayName.toLowerCase().includes(needle) ||
      (item.email?.toLowerCase().includes(needle) ?? false),
  );
}
