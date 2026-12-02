"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { breadcrumbItems } from "./breadcrumb-model";

export function Breadcrumbs() {
  const pathname = usePathname();
  const { t } = useI18n();
  const items = breadcrumbItems(pathname);
  if (items.length === 0) return null;

  return (
    <nav aria-label={t("common.breadcrumb")} className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 overflow-hidden text-sm text-muted-foreground">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          const label = item.labelKey.includes(".")
            ? t(item.labelKey)
            : item.labelKey;
          return (
            <li key={item.href} className="flex min-w-0 items-center gap-1.5">
              {index > 0 ? (
                <span aria-hidden className="text-border">
                  /
                </span>
              ) : null}
              {current ? (
                <span aria-current="page" className="truncate font-medium text-foreground">
                  {label}
                </span>
              ) : (
                <Link href={item.href} className="truncate hover:text-foreground">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
