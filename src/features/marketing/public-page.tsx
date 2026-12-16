import type { ReactNode } from "react";
import { MarketingFrame } from "@/features/marketing/site-frame";
import type { PublicVisualId } from "@/features/marketing/public-visuals";
import { PublicPageVisual } from "@/components/marketing/public-page-visual";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";

export const instant = false;

export async function PublicPage({
  title,
  description,
  children,
  layout = "article",
  visual,
}: {
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
  layout?: "article" | "wide";
  /** Compact side/header image — fills empty space without adding a tall banner. */
  visual?: PublicVisualId;
}) {
  const signedIn = Boolean(
    getSupabasePublicConfig() && (await getServerAccessToken()),
  );

  const header = (
    <header
      className={
        visual
          ? "grid items-center gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,18rem)] lg:gap-8"
          : "max-w-2xl"
      }
    >
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-base leading-7 text-muted-foreground">
          {description}
        </p>
      </div>
      {visual ? <PublicPageVisual visual={visual} /> : null}
    </header>
  );

  return (
    <MarketingFrame signedIn={signedIn}>
      {layout === "wide" ? (
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          {header}
          <div className="mt-8 sm:mt-10">{children}</div>
        </div>
      ) : (
        <article className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
          {header}
          <div
            className={
              visual
                ? "mt-8 space-y-4 text-[15px] leading-7 break-words text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight"
                : "mt-8 max-w-3xl space-y-4 text-[15px] leading-7 break-words text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight"
            }
          >
            {children}
          </div>
        </article>
      )}
    </MarketingFrame>
  );
}
