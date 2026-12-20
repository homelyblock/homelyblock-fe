import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Inter, Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers";
import { APPEARANCE_THEME_BOOT_SCRIPT } from "@/components/theme/appearance-theme";
import { PlatformThemeSync } from "@/components/theme/platform-theme-sync";
import { ThemeSync } from "@/components/theme/theme-sync";
import { getSiteUrl } from "@/features/marketing/public-metadata";
import { PLATFORM_THEME_BOOT_SCRIPT } from "@/features/themes/boot-script";
import {
  activeThemeStyleTag,
  loadActiveThemeSafe,
} from "@/features/themes/load-active-theme";
import { isLocale, type Locale } from "@/i18n/types";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const siteUrl = getSiteUrl();

const appDescription =
  "Manage residents, maintenance, visitors, complaints and everyday society operations in one simple platform.";

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: siteUrl } : {}),
  title: {
    default: "HomelyBlock",
    template: "HomelyBlock",
  },
  description: appDescription,
  applicationName: "HomelyBlock",
  appleWebApp: {
    capable: true,
    title: "HomelyBlock",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "HomelyBlock",
    description: appDescription,
    siteName: "HomelyBlock",
    locale: "en_IN",
    type: "website",
    images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "HomelyBlock" }],
  },
};

export async function generateViewport(): Promise<Viewport> {
  const activeTheme = await loadActiveThemeSafe();
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: [
      {
        media: "(prefers-color-scheme: light)",
        color: activeTheme.colors.primary,
      },
      // Dark browser chrome uses the deep canvas; brand primary stays light-mode.
      { media: "(prefers-color-scheme: dark)", color: "#101613" },
    ],
    colorScheme: "light dark",
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const stored = (await cookies()).get("hb-locale")?.value;
  const locale: Locale = isLocale(stored) ? stored : "en";
  const activeTheme = await loadActiveThemeSafe();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${jakarta.variable} ${inter.variable} ${notoDevanagari.variable} h-full antialiased`}
    >
      <head>
        <style
          id="hb-platform-theme"
          dangerouslySetInnerHTML={{ __html: activeThemeStyleTag(activeTheme) }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <script
          dangerouslySetInnerHTML={{
            __html: `${APPEARANCE_THEME_BOOT_SCRIPT}${PLATFORM_THEME_BOOT_SCRIPT}`,
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow"
        >
          Skip to content
        </a>
        <ThemeSync />
        <PlatformThemeSync theme={activeTheme} />
        <AppProviders initialLocale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
