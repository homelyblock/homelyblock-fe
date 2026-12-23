"use client";

import { Languages } from "lucide-react";
import { MenuSelect } from "@/components/ui/menu-select";
import { LOCALE_LABELS, LOCALES, type Locale } from "./types.ts";
import { useI18n } from "./provider.tsx";

export function LanguageSwitcher({
  className = "",
  variant = "control",
}: {
  className?: string;
  /** "menu" shows a labelled row for use inside a menu. */
  variant?: "control" | "menu";
}) {
  const { locale, setLocale, t } = useI18n();

  if (variant === "menu") {
    return (
      <MenuSelect
        icon={Languages}
        label={t("language.label")}
        value={locale}
        options={LOCALES.map((item) => ({ value: item, label: LOCALE_LABELS[item] }))}
        onChange={setLocale}
      />
    );
  }

  return (
    <label className="inline-flex min-w-0 shrink-0 items-center">
      <span className="sr-only">{t("language.label")}</span>
      <select
        aria-label={t("language.label")}
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        className={`h-11 max-w-28 rounded-lg border border-border bg-muted px-2 text-sm font-medium text-foreground ${className}`}
      >
        {LOCALES.map((item) => (
          <option key={item} value={item}>
            {LOCALE_LABELS[item]}
          </option>
        ))}
      </select>
    </label>
  );
}
