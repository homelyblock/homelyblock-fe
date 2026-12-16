"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Building2,
  Check,
  ClipboardList,
  IdCard,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { HeroLivePulse } from "@/features/marketing/hero-live-pulse";
import { fetchPlatformStats } from "@/features/marketing/platform-stats";
import { useI18n } from "@/i18n/provider";

const primaryCta =
  "landing-cta-primary inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-primary px-6 text-base font-medium text-primary-foreground";
const secondaryCta =
  "inline-flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-border/70 bg-background/85 px-5 text-base font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-muted/60";
const textLink =
  "inline-flex text-sm font-semibold text-accent-strong underline-offset-4 hover:underline";

type TourKey = "homes" | "bills" | "visitors" | "notices" | "complaints";

const TOUR: {
  key: TourKey;
  icon: LucideIcon;
  titleKey: string;
  bodyKey: string;
  image: string;
  imageAltKey: string;
}[] = [
  {
    key: "homes",
    icon: Building2,
    titleKey: "landing.tourHomesTitle",
    bodyKey: "landing.tourHomesBody",
    image: "/marketing/landing-buildings.jpg",
    imageAltKey: "landing.tourHomesAlt",
  },
  {
    key: "bills",
    icon: Receipt,
    titleKey: "landing.tourBillsTitle",
    bodyKey: "landing.tourBillsBody",
    image: "/marketing/landing-billing.jpg",
    imageAltKey: "landing.tourBillsAlt",
  },
  {
    key: "visitors",
    icon: IdCard,
    titleKey: "landing.tourVisitorsTitle",
    bodyKey: "landing.tourVisitorsBody",
    image: "/marketing/landing-visitors-gate.jpg",
    imageAltKey: "landing.visitorsImageAlt",
  },
  {
    key: "notices",
    icon: Megaphone,
    titleKey: "landing.tourNoticesTitle",
    bodyKey: "landing.tourNoticesBody",
    image: "/marketing/landing-notices.jpg",
    imageAltKey: "landing.tourNoticesAlt",
  },
  {
    key: "complaints",
    icon: MessageSquareWarning,
    titleKey: "landing.tourComplaintsTitle",
    bodyKey: "landing.tourComplaintsBody",
    image: "/marketing/landing-product-lobby.jpg",
    imageAltKey: "landing.productImageAlt",
  },
];

export function LandingContent({ signedIn }: { signedIn: boolean }) {
  const { t } = useI18n();
  const [tourKey, setTourKey] = useState<TourKey>("homes");
  const primaryHref = signedIn ? "/societies" : "/sign-up";
  const primaryLabel = signedIn
    ? t("landing.openSocieties")
    : t("landing.finalCtaPrimary");

  const statsQuery = useQuery({
    queryKey: ["platform-stats"],
    queryFn: fetchPlatformStats,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const stats = statsQuery.data;
  const activeTour = TOUR.find((item) => item.key === tourKey) ?? TOUR[0]!;
  const ActiveIcon = activeTour.icon;

  const liveStats = [
    {
      label: t("landing.proofSocieties"),
      value: statsQuery.isLoading ? "…" : String(stats?.societies ?? "—"),
    },
    {
      label: t("landing.proofHomes"),
      value: statsQuery.isLoading ? "…" : String(stats?.units ?? "—"),
    },
    {
      label: t("landing.proofMemberships"),
      value: statsQuery.isLoading ? "…" : String(stats?.memberships ?? "—"),
    },
    {
      label: t("landing.pulseActivityMonth"),
      value: statsQuery.isLoading
        ? "…"
        : String(stats?.activityThisMonth ?? "—"),
    },
  ];

  const pillars: { icon: LucideIcon; titleKey: string; bodyKey: string }[] = [
    {
      icon: Building2,
      titleKey: "landing.ecoAdminTitle",
      bodyKey: "landing.pillarAdminShort",
    },
    {
      icon: Receipt,
      titleKey: "landing.ecoFinanceTitle",
      bodyKey: "landing.pillarFinanceShort",
    },
    {
      icon: Users,
      titleKey: "landing.ecoResidentTitle",
      bodyKey: "landing.pillarResidentShort",
    },
  ];

  const roles: { icon: LucideIcon; titleKey: string; bodyKey: string }[] = [
    {
      icon: ClipboardList,
      titleKey: "landing.adminTitle",
      bodyKey: "landing.roleAdminShort",
    },
    {
      icon: Users,
      titleKey: "landing.residentTitle",
      bodyKey: "landing.roleResidentShort",
    },
    {
      icon: ShieldCheck,
      titleKey: "landing.gateTitle",
      bodyKey: "landing.roleGateShort",
    },
  ];

  const steps = [
    [t("landing.step1Title"), t("landing.step1Short")],
    [t("landing.step2Title"), t("landing.step2Short")],
    [t("landing.step3Title"), t("landing.step3Short")],
  ];

  const questions = [
    [t("landing.q1"), t("landing.a1")],
    [t("landing.q2"), t("landing.a2")],
    [t("landing.q4"), t("landing.a4")],
    [t("landing.q3"), t("landing.a3")],
  ];

  return (
    <>
      {/* Hero — compact on phones so CTAs + pulse stay near the fold */}
      <section className="relative isolate overflow-x-clip lg:min-h-[min(42rem,94dvh)]">
        <Image
          src="/marketing/landing-hero-society.jpg"
          alt={t("landing.heroImageAlt")}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_38%]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-[color-mix(in_srgb,var(--theme-bg)_96%,transparent)] via-[color-mix(in_srgb,var(--theme-bg)_84%,transparent)] to-[color-mix(in_srgb,var(--theme-bg)_30%,transparent)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-[color-mix(in_srgb,var(--theme-bg)_30%,transparent)]"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-6 px-4 py-10 sm:gap-8 sm:px-6 sm:py-12 lg:min-h-[min(42rem,94dvh)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 lg:py-16">
          <div className="motion-hero-copy max-w-xl">
            <p className="text-sm font-semibold tracking-wide text-primary">
              {t("landing.heroEyebrow")}
            </p>
            <p className="mt-3 text-[clamp(2.35rem,10vw,4rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-foreground sm:mt-4">
              {t("landing.brand")}
            </p>
            <h1 className="mt-4 max-w-[22ch] text-[1.35rem] font-semibold tracking-tight text-balance text-foreground sm:mt-5 sm:text-3xl sm:leading-snug">
              {t("landing.title")}
            </h1>
            <p className="mt-3 max-w-md text-[0.95rem] leading-7 text-muted-foreground sm:mt-4 sm:text-lg">
              {t("landing.subtitleShort")}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:items-center sm:gap-3">
              <Link href={primaryHref} className={`${primaryCta} w-full sm:w-auto`}>
                {primaryLabel}
              </Link>
              <Link href="/#tour" className={`${secondaryCta} w-full sm:w-auto`}>
                {t("landing.exploreProduct")}
              </Link>
            </div>
          </div>
          <div className="motion-hero-art relative w-full max-w-xl justify-self-stretch overflow-x-clip sm:justify-self-end lg:max-w-none">
            <HeroLivePulse />
          </div>
        </div>
      </section>

      {/* Interactive product tour */}
      <section
        id="tour"
        className="scroll-mt-20 border-y border-border bg-[color-mix(in_srgb,var(--theme-sage)_18%,var(--theme-bg))]"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">
              {t("landing.tourEyebrow")}
            </p>
            <h2 className="mt-3 text-[1.65rem] font-semibold tracking-tight text-balance sm:text-4xl">
              {t("landing.tourTitle")}
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              {t("landing.tourBody")}
            </p>
          </div>

          <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] snap-x snap-mandatory lg:mx-0 lg:mt-8 lg:flex-wrap lg:px-0 lg:snap-none [&::-webkit-scrollbar]:hidden">
            {TOUR.map((item) => {
              const selected = item.key === tourKey;
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTourKey(item.key)}
                  className={
                    selected
                      ? "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      : "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border border-border/80 bg-background/70 px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                  }
                >
                  <Icon aria-hidden className="size-4" strokeWidth={2.25} />
                  {t(item.titleKey)}
                </button>
              );
            })}
          </div>

          <div
            key={activeTour.key}
            className="landing-module-panel mt-6 grid overflow-hidden rounded-2xl border border-border/70 bg-background shadow-[var(--theme-shadow)] sm:mt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"
          >
            <div className="relative aspect-[2/1] w-full sm:aspect-[16/11] lg:aspect-auto lg:min-h-[22rem]">
              <Image
                src={activeTour.image}
                alt={t(activeTour.imageAltKey)}
                fill
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="object-cover"
                priority={activeTour.key === "homes"}
              />
            </div>
            <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground sm:size-12">
                <ActiveIcon aria-hidden className="size-5 sm:size-6" strokeWidth={2.25} />
              </span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight sm:mt-5 sm:text-2xl">
                {t(activeTour.titleKey)}
              </h3>
              <p className="mt-2.5 text-[0.95rem] leading-7 text-muted-foreground sm:mt-3 sm:text-base">
                {t(activeTour.bodyKey)}
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Link href={primaryHref} className={`${primaryCta} w-full sm:w-auto`}>
                  {primaryLabel}
                </Link>
                <Link href="/features" className={`${textLink} min-h-11 items-center`}>
                  {t("landing.seeAll")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ecosystem pillars */}
      <section id="ecosystem" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">
              {t("landing.ecosystemEyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("landing.ecosystemTitleShort")}
            </h2>
          </div>
          <ul className="mt-10 grid gap-8 sm:grid-cols-3">
            {pillars.map((pillar) => (
              <li key={pillar.titleKey} className="landing-step">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <pillar.icon aria-hidden className="size-5" strokeWidth={2.25} />
                </span>
                <h3 className="mt-4 text-lg font-semibold tracking-tight">
                  {t(pillar.titleKey)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(pillar.bodyKey)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live stats */}
      <section
        id="stats"
        className="scroll-mt-20 border-y border-border bg-card"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">
                {t("landing.statsEyebrow")}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("landing.statsTitleShort")}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              {t("landing.statsBodyShort")}
            </p>
          </div>
          {statsQuery.isError ? (
            <p className="mt-8 text-sm text-muted-foreground">
              {t("landing.statsUnavailable")}
            </p>
          ) : (
            <ul className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
              {liveStats.map((item) => (
                <li key={item.label} className="border-t border-border pt-4">
                  <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground sm:text-4xl">
                    {item.value}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">{item.label}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">
              {t("landing.howEyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("landing.howTitle")}
            </h2>
          </div>
          <ol className="mt-10 grid gap-8 lg:grid-cols-3">
            {steps.map(([title, body], index) => (
              <li key={title} className="landing-step">
                <span className="flex size-11 items-center justify-center rounded-full bg-accent text-base font-semibold tabular-nums text-accent-foreground">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold tracking-tight">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Visitors highlight */}
      <section
        id="visitors"
        className="scroll-mt-20 border-y border-border bg-[color-mix(in_srgb,var(--theme-sage)_16%,var(--theme-bg))]"
      >
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:py-16">
          <div>
            <p className="text-sm font-semibold text-primary">
              {t("landing.visitorsEyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("landing.visitorsTitleShort")}
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              {t("landing.visitorsBodyShort")}
            </p>
            <ul className="mt-6 space-y-3">
              {[
                t("landing.visitorsPoint1"),
                t("landing.visitorsPoint2"),
                t("landing.visitorsPoint3"),
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm leading-6 text-foreground"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <figure className="relative overflow-hidden rounded-2xl border border-border/70 shadow-[var(--theme-shadow-raised)]">
            <div className="relative aspect-[16/11] w-full">
              <Image
                src="/marketing/landing-visitors-gate.jpg"
                alt={t("landing.visitorsImageAlt")}
                fill
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
          </figure>
        </div>
      </section>

      {/* Who it's for */}
      <section id="audience" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">
              {t("landing.trustEyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("landing.trustTitleShort")}
            </h2>
          </div>
          <ul className="mt-10 grid gap-8 sm:grid-cols-3">
            {roles.map((role) => (
              <li key={role.titleKey}>
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <role.icon aria-hidden className="size-5" strokeWidth={2.25} />
                </span>
                <h3 className="mt-4 text-lg font-semibold tracking-tight">
                  {t(role.titleKey)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(role.bodyKey)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden bg-forest text-forest-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-forest-foreground/10 blur-2xl"
        />
        <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:gap-8 sm:px-6 sm:py-14 lg:flex-row lg:items-end lg:justify-between lg:py-16">
          <div className="max-w-xl">
            <h2 className="text-[1.65rem] font-semibold tracking-tight sm:text-4xl">
              {t("landing.finalCtaTitle")}
            </h2>
            <p className="mt-3 text-[0.95rem] leading-7 text-forest-foreground/85 sm:mt-4 sm:text-base">
              {t("landing.finalCtaBodyShort")}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
            <Link
              href={primaryHref}
              className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-forest-foreground px-6 text-base font-medium text-forest transition-transform hover:scale-[1.02] sm:w-auto"
            >
              {primaryLabel}
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-12 w-full items-center justify-center rounded-lg border border-forest-foreground/35 px-5 text-base font-medium text-forest-foreground hover:bg-forest-foreground/10 sm:w-auto"
            >
              {t("landing.finalCtaSecondary")}
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">
              {t("landing.questionsEyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("landing.questionsTitle")}
            </h2>
          </div>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {questions.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>{question}</span>
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 text-base leading-7 text-muted-foreground">
                  {answer}
                </p>
              </details>
            ))}
          </div>
          <Link href="/faq" className={`${textLink} mt-6`}>
            {t("landing.fullFaq")}
          </Link>
        </div>
      </section>
    </>
  );
}
