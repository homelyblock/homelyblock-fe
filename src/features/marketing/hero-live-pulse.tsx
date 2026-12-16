"use client";

import { useQuery } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";
import { AreaChart } from "@/components/ui/charts";
import { monthShortLabel } from "@/components/ui/charts/tokens";
import { fetchPlatformStats } from "@/features/marketing/platform-stats";
import { useI18n } from "@/i18n/provider";

type PulseMode = "activity" | "growth";

type BarPoint = {
  key: string;
  month: string;
  value: number;
};

export function HeroLivePulse() {
  const { t, intl } = useI18n();
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState<PulseMode>("activity");
  const query = useQuery({
    queryKey: ["platform-stats"],
    queryFn: fetchPlatformStats,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const stats = query.data;
  const monthly = stats?.monthly ?? [];
  const loading = query.isLoading;

  const activityPoints = useMemo(
    () =>
      monthly.map((point) => ({
        key: point.month,
        month: point.month,
        value: point.activity,
      })),
    [monthly],
  );
  const growthPoints = useMemo(
    () =>
      monthly.map((point) => ({
        key: point.month,
        month: point.month,
        value: point.societies + point.buildings,
      })),
    [monthly],
  );

  const highlight = [
    {
      label: t("landing.pulseSocieties"),
      value: loading ? "…" : String(stats?.societies ?? 0),
    },
    {
      label: t("landing.pulseMemberships"),
      value: loading ? "…" : String(stats?.memberships ?? 0),
    },
    {
      label: t("landing.pulseActivityMonth"),
      value: loading ? "…" : String(stats?.activityThisMonth ?? 0),
    },
  ];

  return (
    <div className="landing-hero-art relative w-full overflow-x-clip">
      <div
        aria-hidden
        className="landing-hero-glow absolute -inset-6 rounded-[2.5rem] sm:-inset-8"
        style={{
          background: `radial-gradient(circle at 70% 30%, color-mix(in srgb, var(--theme-sage) 55%, transparent), transparent 65%)`,
        }}
      />

      <div className="relative overflow-hidden rounded-[1.2rem] border border-border/60 bg-[color-mix(in_oklch,var(--theme-surface)_88%,transparent)] shadow-[var(--theme-shadow-raised)] backdrop-blur-md sm:rounded-[1.35rem]">
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.35]"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={`landing-mesh-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--theme-sage)" stopOpacity="0.9" />
              <stop
                offset="55%"
                stopColor="var(--theme-forest)"
                stopOpacity="0.08"
              />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill={`url(#landing-mesh-${uid})`} />
        </svg>

        <div className="relative space-y-4 p-3.5 sm:space-y-5 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {t("landing.pulseTitle")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {query.isError
                  ? t("landing.pulseUnavailable")
                  : t("landing.pulseCaption")}
              </p>
            </div>
            <div
              role="tablist"
              aria-label={t("landing.pulseTitle")}
              className="inline-flex max-w-full rounded-lg border border-border/70 bg-background/70 p-0.5"
            >
              {(
                [
                  ["activity", t("landing.pulseActivityTrend")],
                  ["growth", t("landing.pulseGrowth")],
                ] as const
              ).map(([value, label]) => {
                const active = mode === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(value)}
                    className={
                      active
                        ? "rounded-md bg-primary px-2 py-1.5 text-[11px] font-semibold text-primary-foreground sm:px-2.5"
                        : "rounded-md px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground sm:px-2.5"
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-y border-border/50 py-2.5 sm:gap-3 sm:py-3">
            {highlight.map((item) => (
              <div key={item.label} className="min-w-0">
                <p className="truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                  {item.label}
                </p>
                <p className="mt-1 text-lg font-semibold tracking-tight tabular-nums text-foreground sm:text-2xl">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="min-w-0">
            {mode === "activity" ? (
              <LandingBarChart
                caption={t("landing.pulseActivityTrend")}
                locale={intl}
                emptyLabel={t("landing.pulseUnavailable")}
                points={
                  activityPoints.length > 0
                    ? activityPoints
                    : placeholderPoints()
                }
              />
            ) : (
              <AreaChart
                caption={t("landing.pulseGrowth")}
                locale={intl}
                emptyLabel={t("landing.pulseUnavailable")}
                toneIndex={3}
                height={128}
                points={
                  growthPoints.length > 0 ? growthPoints : placeholderPoints()
                }
              />
            )}
            <p className="mt-2 text-[11px] text-muted-foreground">
              {mode === "activity"
                ? t("landing.pulseActivityTrendHint")
                : t("landing.pulseGrowthHint")}
            </p>
          </div>

          {stats ? (
            <p className="text-[11px] leading-5 text-muted-foreground">
              {t("landing.pulseHomesLive", { count: stats.units })}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function LandingBarChart({
  points,
  caption,
  locale,
  emptyLabel,
}: {
  points: BarPoint[];
  caption: string;
  locale: string;
  emptyLabel: string;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const max = Math.max(1, ...points.map((point) => point.value));
  const empty = points.length > 0 && points.every((point) => point.value <= 0);
  const active =
    points.find((point) => point.key === activeKey) ??
    points[points.length - 1] ??
    null;

  return (
    <figure className="landing-bar-chart min-w-0">
      {empty ? (
        <p className="mb-2 text-xs text-muted-foreground">{emptyLabel}</p>
      ) : null}

      <div className="mb-3 flex items-end justify-between gap-3">
        <p className="text-[11px] font-medium text-muted-foreground">
          {caption}
        </p>
        {active && active.value > 0 ? (
          <p className="text-sm font-semibold tabular-nums text-foreground">
            <span className="text-muted-foreground">
              {monthShortLabel(active.month, locale)} ·{" "}
            </span>
            {active.value}
          </p>
        ) : null}
      </div>

      <div
        className="relative rounded-2xl border border-border/50 bg-[color-mix(in_oklch,var(--theme-bg)_55%,transparent)] px-2.5 pb-2 pt-4 sm:px-3"
        onMouseLeave={() => setActiveKey(null)}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-3 top-4 bottom-8 grid grid-rows-3"
        >
          <span className="border-t border-dashed border-border/50" />
          <span className="border-t border-dashed border-border/40" />
          <span className="border-t border-dashed border-border/30" />
        </div>

        <div
          className="relative flex h-[9.5rem] min-w-0 items-end gap-2 sm:gap-2.5"
          role="img"
          aria-label={caption}
        >
          {points.map((point, index) => {
            const ratio = point.value <= 0 ? 0 : point.value / max;
            const barHeight = Math.max(ratio * 100, point.value > 0 ? 12 : 4);
            const label = monthShortLabel(point.month, locale);
            const isActive = activeKey === point.key || (!activeKey && index === points.length - 1);
            const dimmed = activeKey != null && activeKey !== point.key;

            return (
              <button
                key={point.key}
                type="button"
                className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2 rounded-xl outline-none transition-[opacity,transform] duration-200 focus-visible:ring-2 focus-visible:ring-[color-mix(in_oklch,var(--theme-primary)_35%,transparent)]"
                style={{ opacity: dimmed ? 0.38 : 1 }}
                aria-label={`${label}: ${point.value}`}
                aria-pressed={isActive}
                onMouseEnter={() => setActiveKey(point.key)}
                onFocus={() => setActiveKey(point.key)}
                onClick={() => setActiveKey(point.key)}
              >
                <div className="relative flex w-full flex-1 items-end justify-center">
                  <span
                    aria-hidden
                    className="absolute inset-x-[18%] bottom-0 top-0 rounded-full bg-[color-mix(in_oklch,var(--theme-forest)_6%,transparent)]"
                  />
                  <span
                    className="landing-bar-fill relative z-[1] w-[64%] max-w-[2.75rem] rounded-full"
                    style={{
                      height: `${barHeight}%`,
                      animationDelay: `${index * 45}ms`,
                      background: isActive
                        ? "linear-gradient(180deg, color-mix(in oklch, var(--theme-accent-strong) 35%, var(--theme-primary)), var(--theme-primary))"
                        : "linear-gradient(180deg, color-mix(in oklch, var(--theme-primary) 70%, white), var(--theme-primary))",
                      boxShadow: isActive
                        ? "0 10px 24px color-mix(in oklch, var(--theme-primary) 28%, transparent)"
                        : "0 6px 14px color-mix(in oklch, var(--theme-primary) 12%, transparent)",
                    }}
                  >
                    <span
                      aria-hidden
                      className="absolute inset-x-1 top-1 h-2 rounded-full bg-white/35"
                    />
                  </span>
                </div>
                <span
                  className={`max-w-full truncate text-[10px] sm:text-[11px] ${
                    isActive
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </figure>
  );
}

function placeholderPoints(): BarPoint[] {
  return Array.from({ length: 6 }, (_, index) => ({
    key: `empty-${index}`,
    month: `2000-${String(index + 1).padStart(2, "0")}`,
    value: 0,
  }));
}
