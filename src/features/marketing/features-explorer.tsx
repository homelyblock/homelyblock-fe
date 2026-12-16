"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Building2,
  ClipboardList,
  IdCard,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  ShieldCheck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/i18n/provider";

type FeatureKey =
  | "residents"
  | "structure"
  | "billing"
  | "payments"
  | "notices"
  | "complaints"
  | "visitors"
  | "households"
  | "services"
  | "admin";

const FEATURES: {
  key: FeatureKey;
  icon: LucideIcon;
  titleKey: string;
  bodyKey: string;
  image: string;
  imageAltKey: string;
}[] = [
  {
    key: "residents",
    icon: Users,
    titleKey: "featuresPage.residentsTitle",
    bodyKey: "featuresPage.residentsBody",
    image: "/marketing/landing-buildings.jpg",
    imageAltKey: "landing.tourHomesAlt",
  },
  {
    key: "structure",
    icon: Building2,
    titleKey: "featuresPage.structureTitle",
    bodyKey: "featuresPage.structureBody",
    image: "/marketing/landing-buildings.jpg",
    imageAltKey: "landing.tourHomesAlt",
  },
  {
    key: "billing",
    icon: Receipt,
    titleKey: "featuresPage.billingTitle",
    bodyKey: "featuresPage.billingBody",
    image: "/marketing/landing-billing.jpg",
    imageAltKey: "landing.tourBillsAlt",
  },
  {
    key: "payments",
    icon: ClipboardList,
    titleKey: "featuresPage.paymentsTitle",
    bodyKey: "featuresPage.paymentsBody",
    image: "/marketing/landing-billing.jpg",
    imageAltKey: "landing.tourBillsAlt",
  },
  {
    key: "notices",
    icon: Megaphone,
    titleKey: "featuresPage.noticesTitle",
    bodyKey: "featuresPage.noticesBody",
    image: "/marketing/landing-notices.jpg",
    imageAltKey: "landing.tourNoticesAlt",
  },
  {
    key: "complaints",
    icon: MessageSquareWarning,
    titleKey: "featuresPage.complaintsTitle",
    bodyKey: "featuresPage.complaintsBody",
    image: "/marketing/landing-product-lobby.jpg",
    imageAltKey: "landing.productImageAlt",
  },
  {
    key: "visitors",
    icon: IdCard,
    titleKey: "featuresPage.visitorsTitle",
    bodyKey: "featuresPage.visitorsBody",
    image: "/marketing/landing-visitors-gate.jpg",
    imageAltKey: "landing.visitorsImageAlt",
  },
  {
    key: "households",
    icon: Users,
    titleKey: "featuresPage.householdsTitle",
    bodyKey: "featuresPage.householdsBody",
    image: "/marketing/landing-household.jpg",
    imageAltKey: "featuresPage.householdsAlt",
  },
  {
    key: "services",
    icon: Wrench,
    titleKey: "featuresPage.servicesTitle",
    bodyKey: "featuresPage.servicesBody",
    image: "/marketing/landing-product-lobby.jpg",
    imageAltKey: "landing.productImageAlt",
  },
  {
    key: "admin",
    icon: ShieldCheck,
    titleKey: "featuresPage.adminTitle",
    bodyKey: "featuresPage.adminBody",
    image: "/marketing/landing-hero-society.jpg",
    imageAltKey: "landing.heroImageAlt",
  },
];

export function FeaturesExplorer() {
  const { t } = useI18n();
  const [active, setActive] = useState<FeatureKey>("residents");
  const current = FEATURES.find((item) => item.key === active) ?? FEATURES[0]!;
  const Icon = current.icon;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] snap-x snap-mandatory sm:mx-0 sm:px-0 sm:snap-none [&::-webkit-scrollbar]:hidden">
        {FEATURES.map((item) => {
          const selected = item.key === active;
          const ItemIcon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={selected}
              onClick={() => setActive(item.key)}
              className={
                selected
                  ? "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground"
                  : "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border border-border/80 bg-background/80 px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground"
              }
            >
              <ItemIcon aria-hidden className="size-4" strokeWidth={2.25} />
              {t(item.titleKey)}
            </button>
          );
        })}
      </div>

      <div
        key={current.key}
        className="landing-module-panel grid overflow-hidden rounded-2xl border border-border/70 bg-background shadow-[var(--theme-shadow)] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
      >
        <div className="relative aspect-[2/1] w-full sm:aspect-[16/11] lg:aspect-auto lg:min-h-[24rem]">
          <Image
            src={current.image}
            alt={t(current.imageAltKey)}
            fill
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="object-cover"
            priority={current.key === "residents"}
          />
        </div>
        <div className="flex flex-col justify-center p-5 sm:p-8">
          <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground sm:size-12">
            <Icon aria-hidden className="size-5 sm:size-6" strokeWidth={2.25} />
          </span>
          <h2 className="mt-4 text-xl font-semibold tracking-tight sm:mt-5 sm:text-2xl">
            {t(current.titleKey)}
          </h2>
          <p className="mt-2.5 text-[0.95rem] leading-7 text-muted-foreground sm:mt-3 sm:text-base">
            {t(current.bodyKey)}
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              href="/sign-up"
              className="landing-cta-primary inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground sm:w-auto"
            >
              {t("landing.finalCtaPrimary")}
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex h-11 items-center text-sm font-semibold text-accent-strong underline-offset-4 hover:underline"
            >
              {t("landing.secondaryCta")}
            </Link>
          </div>
        </div>
      </div>

      <p className="text-sm leading-6 text-muted-foreground">
        {t("featuresPage.limits")}
      </p>
    </div>
  );
}
