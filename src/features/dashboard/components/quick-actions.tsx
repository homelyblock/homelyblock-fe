"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { quickActionGridClassName } from "@/components/ui/control";
import { useI18n } from "@/i18n/provider";
import type { QuickActionLink } from "../links";

type QuickActionsProps = {
  societyId: string;
  actions: string[];
  catalog: Record<string, QuickActionLink>;
};

export function QuickActions({
  societyId,
  actions,
  catalog,
}: QuickActionsProps) {
  const { t } = useI18n();
  const items = actions
    .map((key) => {
      const entry = catalog[key];
      if (!entry) return null;
      return { key, ...entry };
    })
    .filter(
      (
        item,
      ): item is {
        key: string;
        href: (id: string) => string;
        label: string;
        icon: LucideIcon;
      } => Boolean(item),
    );

  if (items.length === 0) return null;

  return (
    <div className={quickActionGridClassName}>
      {items.map((item) => {
        const Icon = item.icon;
        const label =
          t(`actions.${item.key}`) === `actions.${item.key}`
            ? item.label
            : t(`actions.${item.key}`);
        return (
          <Link
            key={item.key}
            href={item.href(societyId)}
            className="surface-card flex min-h-11 items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/50 md:min-h-0"
          >
            <span className="icon-tile size-9 shrink-0 rounded-xl">
              <Icon aria-hidden className="size-4" strokeWidth={1.9} />
            </span>
            <span className="min-w-0 flex-1 leading-snug">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
