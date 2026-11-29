import { getPublicConfig } from "@/config/public-env";
import { buildThemeStyleCss } from "./apply-theme";
import { PLATFORM_THEME_CACHE_TAG } from "./cache-tag";
import { EVERGREEN_IVORY_COLORS } from "./theme-colors";
import type { ActiveTheme } from "./types";

const FALLBACK: ActiveTheme = {
  id: "fallback-evergreen-ivory",
  name: "Evergreen & Ivory",
  colors: EVERGREEN_IVORY_COLORS,
  updatedAt: new Date(0).toISOString(),
};

/**
 * Server-side active theme load for RootLayout. Never throws — falls back to
 * Evergreen & Ivory so marketing and auth pages still render.
 *
 * Tagged so apply/active-edit can call `invalidatePlatformThemeCache()` and
 * expire this entry immediately (`revalidateTag(..., { expire: 0 })`).
 */
export async function loadActiveThemeSafe(): Promise<ActiveTheme> {
  try {
    const { apiUrl } = getPublicConfig();
    const response = await fetch(`${apiUrl}/api/v1/themes/active`, {
      next: { revalidate: 60, tags: [PLATFORM_THEME_CACHE_TAG] },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return FALLBACK;
    const body = (await response.json()) as { data?: ActiveTheme };
    if (!body.data?.colors) return FALLBACK;
    return body.data;
  } catch {
    return FALLBACK;
  }
}

export function activeThemeStyleTag(theme: ActiveTheme): string {
  return buildThemeStyleCss(theme.colors);
}

export { FALLBACK as FALLBACK_ACTIVE_THEME };
