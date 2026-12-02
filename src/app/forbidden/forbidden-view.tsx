"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusPage } from "@/components/layout/status-views";
import { useI18n } from "@/i18n/provider";

export function ForbiddenView() {
  const { t } = useI18n();
  return (
    <StatusPage
      code={t("forbidden.code")}
      title={t("forbidden.title")}
      description={t("forbidden.body")}
    >
      <Link href="/societies" className={buttonVariants()}>
        {t("forbidden.societies")}
      </Link>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        {t("forbidden.home")}
      </Link>
    </StatusPage>
  );
}
