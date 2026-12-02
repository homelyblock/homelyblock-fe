import Link from "next/link";
import type { ReactNode } from "react";

type SectionHeaderProps = {
  title: string;
  description?: string;
  action?: { href: string; label: string };
  trailing?: ReactNode;
};

/** Compact section title used inside dashboards and detail pages. */
export function SectionHeader({
  title,
  description,
  action,
  trailing,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {trailing ? (
        <div className="flex flex-wrap gap-2">{trailing}</div>
      ) : null}
      {!trailing && action ? (
        <Link
          href={action.href}
          className="text-sm font-medium text-primary hover:underline"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
