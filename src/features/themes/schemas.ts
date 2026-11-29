import { z } from "zod";

/** Keep aligned with THEME_COLOR_KEYS in theme-colors.ts. */
const COLOR_KEYS = [
  "primary",
  "primaryHover",
  "primaryLight",
  "primaryForeground",
  "accentStrong",
  "background",
  "surface",
  "surfaceMuted",
  "tableHeader",
  "text",
  "textSecondary",
  "border",
  "sidebar",
  "sidebarForeground",
  "sidebarAccent",
  "sidebarAccentForeground",
  "topNav",
  "topNavText",
  "inputBackground",
  "inputBorder",
  "focusRing",
  "success",
  "warning",
  "danger",
  "info",
] as const;

const hexSchema = z
  .string()
  .trim()
  .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, "Use a valid hex color like #244c3a");

const colorsShape = Object.fromEntries(
  COLOR_KEYS.map((key) => [key, hexSchema]),
) as Record<(typeof COLOR_KEYS)[number], typeof hexSchema>;

export const themeColorsSchema = z.object(colorsShape);

export const themeFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional()
    .or(z.literal("")),
  colors: themeColorsSchema,
});

export type ThemeFormValues = z.infer<typeof themeFormSchema>;
