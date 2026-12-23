"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { cn } from "cn";

type BackLinkProps = {
  href: string;
  labelKey: string;
  /** Page title shown beside the icon — uses the remaining row space. */
  title?: string;
  /** Same, as a message key, for server pages that cannot translate. */
  titleKey?: string;
  className?: string;
};

/**
 * Compact back control: icon only (label is aria/title).
 * Pass `title` to fill the row after the icon instead of a separate page header.
 */
export function BackLink({ href, labelKey, title, titleKey, className }: BackLinkProps) {
  const { t } = useI18n();
  const heading = title ?? (titleKey ? t(titleKey) : undefined);
  const translated = t(labelKey);
  const label = translated === labelKey ? labelKey : translated;
  const backLabel = t("common.backTo", { label });

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <Link
        href={href}
        aria-label={backLabel}
        title={backLabel}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-[var(--theme-surface)] text-foreground shadow-sm hover:bg-muted/60"
      >
        <ArrowLeft aria-hidden className="size-4" strokeWidth={2.25} />
      </Link>
      {heading ? (
        <h1 className="page-title min-w-0 flex-1 truncate">{heading}</h1>
      ) : null}
    </div>
  );
}
