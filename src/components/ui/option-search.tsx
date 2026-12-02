"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { controlClassName } from "@/components/ui/control";
import { useI18n } from "@/i18n/provider";

type OptionSearchProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  total?: number;
  shown?: number;
  /**
   * When true, typing does not notify the parent until the search button
   * (or Enter) is used — same pattern as registered-user search.
   */
  requireSubmit?: boolean;
};

/** Search box for a capped option list. The parent refetches with the typed text. */
export function OptionSearch({
  id,
  label,
  value,
  onChange,
  total,
  shown,
  requireSubmit = false,
}: OptionSearchProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(value);
  const truncated = total !== undefined && shown !== undefined && total > shown;

  useEffect(() => {
    setDraft(value);
  }, [value]);

  function commit() {
    const next = draft.trim();
    onChange(next);
  }

  if (!requireSubmit) {
    return (
      <div className="space-y-1">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={label}
          className={controlClassName}
          autoComplete="off"
        />
        {truncated ? (
          <p className="text-xs text-muted-foreground">
            {t("directory.showing", { shown: shown!, total: total! })}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
          }}
          placeholder={label}
          className={`${controlClassName} min-w-0 flex-1`}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={commit}
          disabled={draft.trim().length === 0 && value.length === 0}
          aria-label={t("directory.search")}
          title={t("directory.search")}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-[var(--theme-input-background)] text-foreground shadow-sm hover:border-ring/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Search aria-hidden className="size-4" strokeWidth={2} />
        </button>
      </div>
      {truncated ? (
        <p className="text-xs text-muted-foreground">
          {t("directory.showing", { shown: shown!, total: total! })}
        </p>
      ) : null}
    </div>
  );
}
