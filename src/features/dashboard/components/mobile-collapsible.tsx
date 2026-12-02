"use client";

import { useRef, type ReactNode } from "react";
import { useViewportHidden } from "@/components/layout/use-viewport-hidden";

type MobileCollapsibleProps = {
  summary: string;
  children: ReactNode;
};

/**
 * Progressive disclosure for secondary dashboard content.
 * Phone/PWA: collapsed <details>. Desktop (md+): always expanded, no chrome.
 * The hidden copy is inert so assistive tech sees one tree.
 */
export function MobileCollapsible({ summary, children }: MobileCollapsibleProps) {
  const mobileRef = useRef<HTMLDetailsElement>(null);
  const desktopRef = useRef<HTMLDivElement>(null);
  useViewportHidden(mobileRef, "desktop");
  useViewportHidden(desktopRef, "mobile");

  return (
    <>
      <details ref={mobileRef} className="surface-card px-4 py-3 md:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          {summary}
        </summary>
        <div className="mt-4 space-y-5 sm:space-y-8">{children}</div>
      </details>
      <div ref={desktopRef} className="hidden space-y-8 md:contents">
        {children}
      </div>
    </>
  );
}
