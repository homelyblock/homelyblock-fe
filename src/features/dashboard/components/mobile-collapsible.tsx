import type { ReactNode } from "react";

type MobileCollapsibleProps = {
  summary: string;
  children: ReactNode;
};

/**
 * Progressive disclosure for secondary dashboard content.
 * Phone/PWA: collapsed <details>. Desktop (md+): always expanded, no chrome.
 */
export function MobileCollapsible({ summary, children }: MobileCollapsibleProps) {
  return (
    <>
      <details className="surface-card px-4 py-3 md:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          {summary}
        </summary>
        <div className="mt-4 space-y-5 sm:space-y-8">{children}</div>
      </details>
      <div className="hidden space-y-8 md:contents">{children}</div>
    </>
  );
}
