"use server";

import { revalidateTag } from "next/cache";
import { PLATFORM_THEME_CACHE_TAG } from "./cache-tag";

/**
 * Immediately expire the SSR fetch cache for the active platform theme.
 * Call only after a successful apply or after saving the currently active theme.
 *
 * Next.js 16 requires a cacheLife profile; `{ expire: 0 }` forces the next
 * request to block on a fresh fetch instead of serving stale content.
 */
export async function invalidatePlatformThemeCache(): Promise<void> {
  try {
    revalidateTag(PLATFORM_THEME_CACHE_TAG, { expire: 0 });
  } catch {
    // Never fail the owner action if cache coordination is unavailable.
  }
}
