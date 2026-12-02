"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";

export function wrongSocietyHref(societyId: string, suffix: string): string {
  return `/societies/${societyId}${suffix}`;
}

export function WrongSocietyNotice({ href }: { href: string }) {
  const { t } = useI18n();
  return (
    <div className="surface-card space-y-3 px-4 py-4 sm:px-5 sm:py-5">
      <p className="text-sm text-foreground">{t("work.differentSociety")}</p>
      <Link href={href} className={buttonVariants({ variant: "outline" })}>
        {t("work.openInSociety")}
      </Link>
    </div>
  );
}
