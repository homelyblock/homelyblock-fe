"use client";

import { useEffect } from "react";
import {
  applyTheme,
  resolveThemeChoice,
  THEME_STORAGE_KEY,
} from "./appearance-theme";

export function ThemeSync() {
  useEffect(() => {
    const choice = resolveThemeChoice(
      window.localStorage.getItem(THEME_STORAGE_KEY),
    );
    applyTheme(choice);
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return null;
}
