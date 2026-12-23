"use client";

import { useSyncExternalStore } from "react";
import { SunMoon } from "lucide-react";
import { MenuSelect } from "@/components/ui/menu-select";
import { useI18n } from "@/i18n/provider";
import {
  applyTheme,
  DEFAULT_THEME_CHOICE,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  resolveThemeChoice,
  type ThemeChoice,
} from "./appearance-theme";

export {
  applyTheme,
  DEFAULT_THEME_CHOICE,
  THEME_STORAGE_KEY,
  resolveThemeChoice,
  type ThemeChoice,
} from "./appearance-theme";

function subscribeTheme(onChange: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function currentTheme(): ThemeChoice {
  return resolveThemeChoice(window.localStorage.getItem(THEME_STORAGE_KEY));
}

function chooseTheme(next: ThemeChoice) {
  window.localStorage.setItem(THEME_STORAGE_KEY, next);
  applyTheme(next);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function ThemeSwitcher({
  className = "",
  variant = "control",
}: {
  className?: string;
  /** "menu" shows a labelled row for use inside a menu. */
  variant?: "control" | "menu";
}) {
  const { t } = useI18n();
  const choice = useSyncExternalStore(
    subscribeTheme,
    currentTheme,
    () => DEFAULT_THEME_CHOICE,
  );

  if (variant === "menu") {
    return (
      <MenuSelect
        icon={SunMoon}
        label={t("theme.label")}
        value={choice}
        options={[
          { value: "system", label: t("theme.system") },
          { value: "light", label: t("theme.light") },
          { value: "dark", label: t("theme.dark") },
        ]}
        onChange={chooseTheme}
      />
    );
  }

  return (
    <label className="inline-flex min-w-0 shrink-0 items-center">
      <span className="sr-only">{t("theme.label")}</span>
      <select
        aria-label={t("theme.label")}
        value={choice}
        onChange={(event) => chooseTheme(event.target.value as ThemeChoice)}
        className={`h-11 max-w-28 rounded-lg border border-border bg-muted px-2 text-sm font-medium text-foreground ${className}`}
      >
        <option value="system">{t("theme.system")}</option>
        <option value="light">{t("theme.light")}</option>
        <option value="dark">{t("theme.dark")}</option>
      </select>
    </label>
  );
}
