/**
 * Structured theme tokens mapped to `--theme-*` CSS variables.
 * Keep in sync with homelyblock-be/src/themes/theme-colors.ts.
 */

export const THEME_COLOR_KEYS = [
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

export type ThemeColorKey = (typeof THEME_COLOR_KEYS)[number];
export type ThemeColors = Record<ThemeColorKey, string>;

export const THEME_CSS_VAR_MAP: Record<ThemeColorKey, string> = {
  primary: "--theme-primary",
  primaryHover: "--theme-primary-hover",
  primaryLight: "--theme-sage",
  primaryForeground: "--theme-primary-foreground",
  accentStrong: "--theme-accent-strong",
  background: "--theme-bg",
  surface: "--theme-surface",
  surfaceMuted: "--theme-surface-muted",
  tableHeader: "--theme-table-header",
  text: "--theme-text",
  textSecondary: "--theme-text-secondary",
  border: "--theme-border",
  sidebar: "--theme-sidebar",
  sidebarForeground: "--theme-sidebar-foreground",
  sidebarAccent: "--theme-sidebar-accent",
  sidebarAccentForeground: "--theme-sidebar-accent-foreground",
  topNav: "--theme-top-nav",
  topNavText: "--theme-top-nav-text",
  inputBackground: "--theme-input-background",
  inputBorder: "--theme-input-border",
  focusRing: "--theme-focus-ring",
  success: "--theme-success",
  warning: "--theme-warning",
  danger: "--theme-danger",
  info: "--theme-info",
};

export const EVERGREEN_IVORY_COLORS: ThemeColors = {
  primary: "#243b2f",
  primaryHover: "#1a2c23",
  primaryLight: "#e4ede4",
  primaryForeground: "#ffffff",
  accentStrong: "#3d7656",
  background: "#f8f6f0",
  surface: "#ffffff",
  surfaceMuted: "#f3f0e8",
  tableHeader: "#f3f0e8",
  text: "#252b27",
  textSecondary: "#556057",
  border: "#e6e1d6",
  sidebar: "#f4f1e8",
  sidebarForeground: "#252b27",
  sidebarAccent: "#e4ede4",
  sidebarAccentForeground: "#243b2f",
  topNav: "#fbf9f4",
  topNavText: "#252b27",
  inputBackground: "#ffffff",
  inputBorder: "#e6e1d6",
  focusRing: "#243b2f",
  success: "#1f6b3a",
  warning: "#8a5a12",
  danger: "#9f2d2d",
  info: "#3d5563",
};

/** Previous stock Evergreen values. Live themes that still use them adopt the refined palette. */
const PREVIOUS_STOCK_PRIMARY = "#244c3a";
const PREVIOUS_STOCK_BACKGROUND = "#f7f6f0";

export function refineStockPalette(colors: ThemeColors): ThemeColors {
  try {
    if (
      normalizeHex(colors.primary) === PREVIOUS_STOCK_PRIMARY &&
      normalizeHex(colors.background) === PREVIOUS_STOCK_BACKGROUND
    ) {
      return EVERGREEN_IVORY_COLORS;
    }
  } catch {
    return colors;
  }
  return colors;
}

export const THEME_COLOR_GROUPS: Array<{
  id: string;
  label: string;
  keys: ThemeColorKey[];
}> = [
  {
    id: "brand",
    label: "Brand colors",
    keys: ["primary", "primaryHover", "primaryLight", "primaryForeground", "accentStrong"],
  },
  {
    id: "background",
    label: "Application background",
    keys: ["background", "surfaceMuted", "tableHeader"],
  },
  {
    id: "surfaces",
    label: "Surfaces",
    keys: ["surface", "inputBackground"],
  },
  {
    id: "navigation",
    label: "Navigation",
    keys: [
      "sidebar",
      "sidebarForeground",
      "sidebarAccent",
      "sidebarAccentForeground",
      "topNav",
      "topNavText",
    ],
  },
  {
    id: "typography",
    label: "Typography",
    keys: ["text", "textSecondary"],
  },
  {
    id: "borders",
    label: "Borders and controls",
    keys: ["border", "inputBorder", "focusRing"],
  },
  {
    id: "semantic",
    label: "Semantic status",
    keys: ["success", "warning", "danger", "info"],
  },
];

export const THEME_COLOR_LABELS: Record<ThemeColorKey, string> = {
  primary: "Primary",
  primaryHover: "Primary hover",
  primaryLight: "Primary light",
  primaryForeground: "Primary text",
  accentStrong: "Accent strong",
  background: "Main background",
  surface: "Card / surface",
  surfaceMuted: "Secondary background",
  tableHeader: "Table header",
  text: "Primary text",
  textSecondary: "Secondary text",
  border: "Default border",
  sidebar: "Sidebar background",
  sidebarForeground: "Sidebar text",
  sidebarAccent: "Sidebar selected background",
  sidebarAccentForeground: "Sidebar selected text",
  topNav: "Top navigation background",
  topNavText: "Top navigation text",
  inputBackground: "Input background",
  inputBorder: "Input border",
  focusRing: "Focus ring",
  success: "Success",
  warning: "Warning",
  danger: "Error / destructive",
  info: "Information",
};

const HEX_RE = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/;

export function isValidHex(value: string): boolean {
  return HEX_RE.test(value.trim());
}

export function normalizeHex(value: string): string {
  const trimmed = value.trim();
  if (!HEX_RE.test(trimmed)) {
    throw new Error(`Invalid hex color: ${value}`);
  }
  if (trimmed.length === 4) {
    const r = trimmed[1]!;
    const g = trimmed[2]!;
    const b = trimmed[3]!;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return trimmed.toLowerCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex).slice(1);
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export type ContrastWarning = {
  pair: string;
  foreground: string;
  background: string;
  ratio: number;
  minimum: number;
  severity: "warning" | "critical";
};

const CONTRAST_PAIRS: Array<{
  pair: string;
  foreground: ThemeColorKey;
  background: ThemeColorKey;
  minimum: number;
  criticalBelow: number;
}> = [
  {
    pair: "Primary button text",
    foreground: "primaryForeground",
    background: "primary",
    minimum: 4.5,
    criticalBelow: 3,
  },
  {
    pair: "Body text on background",
    foreground: "text",
    background: "background",
    minimum: 4.5,
    criticalBelow: 3,
  },
  {
    pair: "Body text on surface",
    foreground: "text",
    background: "surface",
    minimum: 4.5,
    criticalBelow: 3,
  },
  {
    pair: "Secondary text on surface",
    foreground: "textSecondary",
    background: "surface",
    minimum: 4.5,
    criticalBelow: 3,
  },
  {
    pair: "Sidebar text",
    foreground: "sidebarForeground",
    background: "sidebar",
    minimum: 4.5,
    criticalBelow: 3,
  },
  {
    pair: "Sidebar active text",
    foreground: "sidebarAccentForeground",
    background: "sidebarAccent",
    minimum: 4.5,
    criticalBelow: 3,
  },
  {
    pair: "Top nav text",
    foreground: "topNavText",
    background: "topNav",
    minimum: 4.5,
    criticalBelow: 3,
  },
];

export function evaluateContrast(colors: ThemeColors): ContrastWarning[] {
  const warnings: ContrastWarning[] = [];
  for (const check of CONTRAST_PAIRS) {
    try {
      const ratio = contrastRatio(colors[check.foreground], colors[check.background]);
      if (ratio + 1e-6 < check.minimum) {
        warnings.push({
          pair: check.pair,
          foreground: colors[check.foreground],
          background: colors[check.background],
          ratio: Math.round(ratio * 100) / 100,
          minimum: check.minimum,
          severity: ratio < check.criticalBelow ? "critical" : "warning",
        });
      }
    } catch {
      // skip invalid draft hex while typing
    }
  }
  return warnings;
}

/** Build a CSS declaration block for light tokens. */
export function colorsToCssDeclarations(colors: ThemeColors): string {
  const primary = normalizeHex(colors.primary);
  const primaryLight = normalizeHex(colors.primaryLight);
  const primaryForeground = normalizeHex(colors.primaryForeground);
  const core = THEME_COLOR_KEYS.map(
    (key) => `${THEME_CSS_VAR_MAP[key]}:${normalizeHex(colors[key])};`,
  ).join("");
  // Aliases used by marketing / chrome that mirror brand tokens.
  const aliases = [
    `--theme-forest:${primary};`,
    `--theme-forest-foreground:${primaryForeground};`,
    `--theme-nav-indicator:${primary};`,
    `--theme-accent:${primaryLight};`,
    `--theme-accent-foreground:${primary};`,
    `--theme-accent-hover:${normalizeHex(colors.accentStrong)};`,
    `--theme-muted:${normalizeHex(colors.textSecondary)};`,
    `--theme-surface-raised:${normalizeHex(colors.surface)};`,
  ].join("");
  return `${core}${aliases}`;
}

/**
 * Dark-mode adaptations: keep deep surfaces, flip primary to the light tint
 * so actions stay readable (same pattern as Evergreen dark).
 */
export function colorsToDarkCssDeclarations(colors: ThemeColors): string {
  const primary = normalizeHex(colors.primary);
  const primaryHover = normalizeHex(colors.primaryHover);
  const primaryLight = normalizeHex(colors.primaryLight);
  const text = normalizeHex(colors.background);
  const textSecondary = normalizeHex(colors.primaryLight);
  return [
    `--theme-bg:#101613;`,
    `--theme-surface:#1a2420;`,
    `--theme-surface-raised:#24302a;`,
    `--theme-surface-muted:#24302a;`,
    `--theme-table-header:#24302a;`,
    `--theme-forest:${primary};`,
    `--theme-forest-foreground:${text};`,
    `--theme-primary:${primaryLight};`,
    `--theme-primary-hover:${text};`,
    `--theme-primary-foreground:${primaryHover};`,
    `--theme-sage:${primaryHover};`,
    `--theme-accent-strong:${primaryLight};`,
    `--theme-text:${text};`,
    `--theme-text-secondary:${textSecondary};`,
    `--theme-border:#3a4a42;`,
    `--theme-sidebar:#24302a;`,
    `--theme-sidebar-foreground:${text};`,
    `--theme-sidebar-accent:${primaryHover};`,
    `--theme-sidebar-accent-foreground:${text};`,
    `--theme-top-nav:#24302a;`,
    `--theme-top-nav-text:${text};`,
    `--theme-input-background:#24302a;`,
    `--theme-input-border:#3a4a42;`,
    `--theme-focus-ring:${primaryLight};`,
    `--theme-success:${normalizeHex(colors.success)};`,
    `--theme-warning:${normalizeHex(colors.warning)};`,
    `--theme-danger:${normalizeHex(colors.danger)};`,
    `--theme-info:${normalizeHex(colors.info)};`,
  ].join("");
}

export const ACTIVE_THEME_STORAGE_KEY = "hb-active-theme";
export const ACTIVE_THEME_EVENT = "hb-active-theme-change";
