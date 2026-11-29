import type { MetadataRoute } from "next";
import { buildWebManifest } from "@/features/pwa/web-manifest";
import { loadActiveThemeSafe } from "@/features/themes/load-active-theme";
import { EVERGREEN_IVORY_COLORS } from "@/features/themes/theme-colors";

/**
 * Web App Manifest. `theme_color` / `background_color` follow the active
 * platform theme when the manifest is fetched.
 *
 * Limitation: already-installed PWAs often cache the manifest and splash
 * assets. OS splash screens and home-screen icons are not guaranteed to update
 * when a Platform Owner applies a new theme. In-app CSS tokens still update.
 * Icons remain the fixed HomelyBlock mark (see scripts/generate-pwa-icons.mjs).
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const theme = await loadActiveThemeSafe();
  return buildWebManifest({
    themeColor: theme.colors.primary || EVERGREEN_IVORY_COLORS.primary,
    backgroundColor: theme.colors.background || EVERGREEN_IVORY_COLORS.background,
  });
}
