import type { MetadataRoute } from "next";

/**
 * Static structure for the web app manifest. Theme colors are injected by the
 * caller from the active platform theme (with Evergreen fallback).
 *
 * Installed PWA splash/icon caches may not refresh when the theme changes.
 */
export function buildWebManifest(colors: {
  themeColor: string;
  backgroundColor: string;
}): MetadataRoute.Manifest {
  return {
    name: "HomelyBlock",
    short_name: "HomelyBlock",
    description:
      "Manage residents, maintenance, visitors, complaints and everyday society operations in one simple platform.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: colors.backgroundColor,
    theme_color: colors.themeColor,
    lang: "en-IN",
    categories: ["business", "productivity", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Sign in",
        short_name: "Sign in",
        description: "Sign in to HomelyBlock",
        url: "/sign-in",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "My societies",
        short_name: "Societies",
        description: "Open your societies list",
        url: "/societies",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
