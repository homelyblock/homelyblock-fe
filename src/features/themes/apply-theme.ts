import {
  ACTIVE_THEME_EVENT,
  ACTIVE_THEME_STORAGE_KEY,
  colorsToCssDeclarations,
  colorsToDarkCssDeclarations,
  refineStockPalette,
  type ThemeColors,
} from "./theme-colors";

export type CachedActiveTheme = {
  id: string;
  name: string;
  colors: ThemeColors;
  updatedAt: string;
};

const STYLE_ID = "hb-platform-theme";

export function buildThemeStyleCss(colors: ThemeColors): string {
  const palette = refineStockPalette(colors);
  return `:root{${colorsToCssDeclarations(palette)}}.dark{${colorsToDarkCssDeclarations(palette)}}`;
}

export function applyThemeColorsToDocument(colors: ThemeColors) {
  if (typeof document === "undefined") return;
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = buildThemeStyleCss(colors);
  syncBrowserThemeColor(colors.primary);
}

/** Best-effort update of theme-color meta for the current browser session. */
function syncBrowserThemeColor(primary: string) {
  try {
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length === 0) {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.content = primary;
      document.head.appendChild(meta);
      return;
    }
    metas.forEach((meta) => {
      const media = meta.getAttribute("media");
      if (!media || media.includes("prefers-color-scheme: light")) {
        meta.setAttribute("content", primary);
      }
    });
  } catch {
    // ignore
  }
}

export function cacheActiveTheme(theme: CachedActiveTheme) {
  try {
    window.localStorage.setItem(ACTIVE_THEME_STORAGE_KEY, JSON.stringify(theme));
    window.dispatchEvent(new Event(ACTIVE_THEME_EVENT));
  } catch {
    // private mode / quota — ignore
  }
}

export function readCachedActiveTheme(): CachedActiveTheme | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_THEME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedActiveTheme;
    if (!parsed?.colors || typeof parsed.colors !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function publishActiveTheme(theme: CachedActiveTheme) {
  applyThemeColorsToDocument(theme.colors);
  cacheActiveTheme(theme);
}
