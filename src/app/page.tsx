import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingContent } from "@/features/marketing/landing-content";
import { MarketingFrame } from "@/features/marketing/site-frame";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { homePathForAccount } from "@/features/auth/account-routing";
import { finishStoredSignup } from "@/features/auth/finish-signup";
import { getServerAccessToken } from "@/features/auth/server-session";
import { fetchMe } from "@/features/societies/api";
import { rethrowIfNavigation } from "@/features/shell/navigation";

export const metadata: Metadata = {
  title: {
    absolute: "HomelyBlock — Your Society. Better Managed.",
  },
  description:
    "Keep residents, homes, maintenance bills, visitors, complaints, and notices together. People see only the societies their role allows.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "HomelyBlock — Your Society. Better Managed.",
    description:
      "Keep residents, homes, maintenance bills, visitors, complaints, and notices together. People see only the societies their role allows.",
    locale: "en_IN",
    type: "website",
  },
};

export const instant = false;

export default async function HomePage() {
  if (getSupabasePublicConfig()) {
    const token = await getServerAccessToken();
    if (token) {
      try {
        const loaded = await fetchMe(token);
        const me =
          loaded.platformRole === "PLATFORM_OWNER"
            ? loaded
            : await finishStoredSignup(token, loaded);
        redirect(homePathForAccount(me));
      } catch (error) {
        rethrowIfNavigation(error);
      }
    }
  }

  return (
    <MarketingFrame signedIn={false}>
      <LandingContent signedIn={false} />
    </MarketingFrame>
  );
}
