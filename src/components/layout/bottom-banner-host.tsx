"use client";

import type { ReactNode } from "react";
import { CookieConsent } from "@/features/marketing/cookie-consent";

/**
 * Single bottom overlay stack for cookie + PWA banners.
 * Positioned via `--hb-bottom-chrome` so society tabs stay clear on phone/PWA.
 */
export function BottomBannerHost({ children }: { children?: ReactNode }) {
  return (
    <div className="hb-bottom-banner-host">
      <CookieConsent />
      {children}
    </div>
  );
}
