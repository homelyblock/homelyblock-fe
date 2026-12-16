"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Building2,
  HelpCircle,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { ContactForm } from "@/features/marketing/contact-form";
import { useI18n } from "@/i18n/provider";

type ContactTopic = "platform" | "society" | "security";

const TOPICS: {
  key: ContactTopic;
  icon: LucideIcon;
  titleKey: string;
  bodyKey: string;
  image: string;
  imageAltKey: string;
  actionHref?: string;
  actionLabelKey?: string;
}[] = [
  {
    key: "platform",
    icon: HelpCircle,
    titleKey: "contactPage.platformTitle",
    bodyKey: "contactPage.platformBody",
    image: "/marketing/contact-desk.jpg",
    imageAltKey: "contactPage.deskAlt",
  },
  {
    key: "society",
    icon: Building2,
    titleKey: "contactPage.societyTitle",
    bodyKey: "contactPage.societyBody",
    image: "/marketing/landing-hero-society.jpg",
    imageAltKey: "landing.heroImageAlt",
    actionHref: "/help",
    actionLabelKey: "contactPage.societyAction",
  },
  {
    key: "security",
    icon: ShieldAlert,
    titleKey: "contactPage.securityTitle",
    bodyKey: "contactPage.securityBody",
    image: "/marketing/landing-visitors-gate.jpg",
    imageAltKey: "landing.visitorsImageAlt",
    actionHref: "/security",
    actionLabelKey: "contactPage.securityAction",
  },
];

export function ContactExplorer() {
  const { t } = useI18n();
  const [topic, setTopic] = useState<ContactTopic>("platform");
  const current = TOPICS.find((item) => item.key === topic) ?? TOPICS[0]!;
  const Icon = current.icon;
  const showForm = topic === "platform" || topic === "security";

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] snap-x snap-mandatory sm:mx-0 sm:px-0 sm:snap-none [&::-webkit-scrollbar]:hidden">
        {TOPICS.map((item) => {
          const selected = item.key === topic;
          const ItemIcon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={selected}
              onClick={() => setTopic(item.key)}
              className={
                selected
                  ? "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                  : "inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border border-border/80 bg-background/80 px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground"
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
        className="landing-module-panel grid overflow-hidden rounded-2xl border border-border/70 bg-background shadow-[var(--theme-shadow)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]"
      >
        <div className="relative aspect-[2/1] w-full sm:aspect-[16/11] lg:aspect-auto lg:min-h-[22rem]">
          <Image
            src={current.image}
            alt={t(current.imageAltKey)}
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
            priority={current.key === "platform"}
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
          {current.actionHref && current.actionLabelKey ? (
            <Link
              href={current.actionHref}
              className="mt-5 inline-flex text-sm font-semibold text-accent-strong underline-offset-4 hover:underline"
            >
              {t(current.actionLabelKey)}
            </Link>
          ) : null}
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {t("contactPage.noPhone")}{" "}
            <Link
              href="/password-reset"
              className="font-medium text-foreground underline underline-offset-4"
            >
              {t("contactPage.passwordReset")}
            </Link>
            .
          </p>
        </div>
      </div>

      {showForm ? (
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--theme-shadow)] sm:p-6">
          <h3 className="text-lg font-semibold tracking-tight">
            {topic === "security"
              ? t("contactPage.securityFormTitle")
              : t("contactPage.formTitle")}
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {topic === "security"
              ? t("contactPage.securityFormHelp")
              : t("contactPage.formHelp")}
          </p>
          <div className="mt-5">
            <ContactForm />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/70 bg-muted/30 px-5 py-6 text-sm leading-6 text-muted-foreground">
          {t("contactPage.societyHint")}
        </div>
      )}
    </div>
  );
}
