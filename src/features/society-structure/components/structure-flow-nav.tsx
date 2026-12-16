"use client";

import Link from "next/link";
import { cn } from "cn";
import { useI18n } from "@/i18n/provider";

export type StructureFlowStep = "buildings" | "units" | "members";

type StructureFlowNavProps = {
  societyId: string;
  step: StructureFlowStep;
  buildingId?: string;
  unitId?: string;
  className?: string;
};

const STEPS: StructureFlowStep[] = ["buildings", "units", "members"];

function stepLabelKey(step: StructureFlowStep) {
  if (step === "buildings") return "structure.stepBuildings" as const;
  if (step === "units") return "structure.stepUnits" as const;
  return "structure.stepMembers" as const;
}

function stepHref(
  societyId: string,
  step: StructureFlowStep,
  buildingId?: string,
  unitId?: string,
) {
  const base = `/societies/${societyId}`;
  if (step === "buildings") return `${base}/buildings`;
  if (step === "units") {
    return buildingId
      ? `${base}/units?buildingId=${encodeURIComponent(buildingId)}`
      : `${base}/units`;
  }
  return unitId
    ? `${base}/members?unitId=${encodeURIComponent(unitId)}`
    : `${base}/members`;
}

export function StructureFlowNav({
  societyId,
  step,
  buildingId,
  unitId,
  className,
}: StructureFlowNavProps) {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("structure.flowTitle")}
      className={cn(
        "surface-card space-y-2 px-3 py-3 sm:px-4 sm:py-3.5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">
          {t("structure.flowTitle")}
        </p>
        <p className="text-xs text-muted-foreground sm:text-right">
          {t("structure.flowHelp")}
        </p>
      </div>
      <ol className="flex flex-wrap gap-1.5">
        {STEPS.map((value, index) => {
          const active = value === step;
          const href = stepHref(societyId, value, buildingId, unitId);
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
                href={href}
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