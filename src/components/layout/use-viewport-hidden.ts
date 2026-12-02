"use client";

import { useEffect, type RefObject } from "react";

/**
 * CSS already hides one of the desktop or phone chrome trees.
 * After mount, mark the inactive tree hidden and inert so assistive tech
 * matches what is on screen, without changing the first server render.
 */
export function useViewportHidden(
  ref: RefObject<HTMLElement | null>,
  hideOn: "mobile" | "desktop",
) {
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const apply = () => {
      const element = ref.current;
      if (!element) return;
      const hide = hideOn === "desktop" ? query.matches : !query.matches;
      element.toggleAttribute("hidden", hide);
      if (hide) element.setAttribute("inert", "");
      else element.removeAttribute("inert");
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [hideOn, ref]);
}
