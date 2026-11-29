"use client";

import { useEffect } from "react";
import {
  applyThemeColorsToDocument,
  cacheActiveTheme,
  type CachedActiveTheme,
} from "@/features/themes/apply-theme";
import type { ActiveTheme } from "@/features/themes/types";

/**
 * Applies the server-fetched active theme and keeps localStorage in sync
 * so the blocking boot script can paint correctly on the next load.
 */
export function PlatformThemeSync({ theme }: { theme: ActiveTheme | null }) {
  useEffect(() => {
    if (!theme) return;
    applyThemeColorsToDocument(theme.colors);
    const cached: CachedActiveTheme = {
      id: theme.id,
      name: theme.name,
      colors: theme.colors,
      updatedAt: theme.updatedAt,
    };
    cacheActiveTheme(cached);
  }, [theme]);

  return null;
}
