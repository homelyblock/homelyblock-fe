import type { ContrastWarning, ThemeColors } from "./theme-colors";

export type PlatformTheme = {
  id: string;
  name: string;
  description: string | null;
  colors: ThemeColors;
  isSystem: boolean;
  isActive: boolean;
  contrastWarnings: ContrastWarning[];
  createdAt: string;
  updatedAt: string;
};

export type ActiveTheme = {
  id: string;
  name: string;
  colors: ThemeColors;
  updatedAt: string;
};

export type ThemeListResult = {
  items: PlatformTheme[];
  activeThemeId: string | null;
};

export type CreateThemeInput = {
  name: string;
  description?: string;
  colors: ThemeColors;
};

export type UpdateThemeInput = {
  name?: string;
  description?: string | null;
  colors?: ThemeColors;
};
