/**
 * Appearance mode (light / dark / system) — separate from platform brand themes.
 * Fresh installs default to light when `hb-theme` is unset or invalid.
 */

export const THEME_STORAGE_KEY = "hb-theme";
export const THEME_CHANGE_EVENT = "hb-theme-change";

export type ThemeChoice = "light" | "dark" | "system";

/** Default when localStorage has no valid preference. */
export const DEFAULT_THEME_CHOICE: ThemeChoice = "light";

export function resolveThemeChoice(
  stored: string | null | undefined,
): ThemeChoice {
  return stored === "light" || stored === "dark" || stored === "system"
    ? stored
    : DEFAULT_THEME_CHOICE;
}

export function themeUsesDarkClass(
  choice: ThemeChoice,
  systemPrefersDark: boolean,
): boolean {
  return choice === "dark" || (choice === "system" && systemPrefersDark);
}

export function applyTheme(choice: ThemeChoice) {
  const dark = themeUsesDarkClass(
    choice,
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  document.documentElement.classList.toggle("dark", dark);
}

/**
 * Blocking inline script: apply `.dark` before paint.
 * Dark only for stored "dark", or stored "system" when OS prefers dark.
 * Missing/invalid storage → light (no `.dark`).
 */
export const APPEARANCE_THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("hb-theme");var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark")}catch(e){}})();`;
