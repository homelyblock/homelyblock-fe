import type { Metadata } from "next";

export function getSiteUrl(): URL | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return new URL(`${url.origin}/`);
  } catch {
    return null;
  }
}

export function publicPageMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const site = getSiteUrl();
  const canonical = site ? new URL(input.path, site).toString() : input.path;
  return {
    // Keep the browser tab / favicon label stable across routes.
    title: { absolute: "HomelyBlock" },
    description: input.description,
    alternates: { canonical },
    openGraph: {
      title: `${input.title} — HomelyBlock`,
      description: input.description,
      url: canonical,
      siteName: "HomelyBlock",
      locale: "en_IN",
      type: "website",
      images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "HomelyBlock" }],
    },
  };
}

export const privateRobots: Metadata = {
  robots: { index: false, follow: false },
};
