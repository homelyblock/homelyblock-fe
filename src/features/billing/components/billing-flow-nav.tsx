"use client";

import Link from "next/link";
import { cn } from "cn";
import { useI18n } from "@/i18n/provider";

export type BillingFlowStep = "invoices" | "config" | "generate";

type BillingFlowNavProps = {
  societyId: string;
  step: BillingFlowStep;
  className?: string;
};

const STEPS: BillingFlowStep[] = ["config", "generate", "invoices"];

function stepLabelKey(step: BillingFlowStep) {
  if (step === "config") return "billing.flowConfig" as const;
  if (step === "generate") return "billing.flowGenerate" as const;
  return "billing.flowInvoices" as const;
}

function stepHref(societyId: string, step: BillingFlowStep) {
  const base = `/societies/${societyId}/billing`;
  if (step === "config") return `${base}/config`;
  if (step === "generate") return `${base}/generate`;
  return base;
}

export function BillingFlowNav({
  societyId,
  step,
  className,
}: BillingFlowNavProps) {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("billing.flowTitle")}
      className={cn(
        "surface-card space-y-2 px-3 py-3 sm:px-4 sm:py-3.5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">
          {t("billing.flowTitle")}
        </p>
        <p className="text-xs text-muted-foreground sm:text-right">
          {t("billing.flowHelp")}
        </p>
      </div>
      <ol className="flex flex-wrap gap-1.5">
        {STEPS.map((value, index) => {
          const active = value === step;
          return (
            <li key={value} className="flex items-center gap-1.5">
              {index > 0 ? (
                <span
                  className="hidden text-muted-foreground sm:inline"
                  aria-hidden
                >
                  →
                </span>
              ) : null}
              <Link
                href={stepHref(societyId, value)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "border-primary/40 bg-[color-mix(in_oklch,var(--primary)_12%,transparent)] text-foreground"
                    : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                {t(stepLabelKey(value))}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
