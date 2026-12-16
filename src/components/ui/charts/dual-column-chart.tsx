"use client";

import { useState } from "react";
import { chartTone, monthShortLabel } from "./tokens";

export type DualColumnPoint = {
  key: string;
  month?: string;
  label?: string;
  primary: number;
  secondary: number;
  primaryDisplay?: string;
  secondaryDisplay?: string;
};

type DualColumnChartProps = {
  points: DualColumnPoint[];
  caption: string;
  primaryLabel: string;
  secondaryLabel: string;
  locale?: string;
  emptyLabel?: string;
  height?: number;
};

export function DualColumnChart({
  points,
  caption,
  primaryLabel,
  secondaryLabel,
  locale = "en",
  emptyLabel,
  height = 150,
}: DualColumnChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const max = Math.max(
    1,
    ...points.flatMap((point) => [point.primary, point.secondary]),
  );
  const empty =
    points.length > 0 &&
    points.every((point) => point.primary <= 0 && point.secondary <= 0);
  const primaryColor = chartTone(0);
  const secondaryColor = chartTone(2);

  return (
    <figure className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-sm"
            style={{ background: primaryColor }}
          />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-sm"
            style={{ background: secondaryColor }}
          />
          {secondaryLabel}
        </span>
      </div>
      {empty && emptyLabel ? (
        <p className="text-xs text-muted-foreground">{emptyLabel}</p>
      ) : null}
      <div
        className="flex min-w-0 items-end gap-2 sm:gap-3"
        role="img"
        aria-label={caption}
        style={{ height }}
        onMouseLeave={() => setActiveKey(null)}
      >
        {points.map((point) => {
          const label =
            point.label ??
            (point.month ? monthShortLabel(point.month, locale) : point.key);
          const primaryH =
            point.primary <= 0 ? 4 : Math.max(8, (point.primary / max) * 100);
          const secondaryH =
            point.secondary <= 0
              ? 4
              : Math.max(8, (point.secondary / max) * 100);
          const isActive = activeKey === point.key;
          const dimmed = activeKey != null && !isActive;
          return (
            <button
              key={point.key}
              type="button"
              className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 rounded-lg outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-[color-mix(in_oklch,var(--theme-primary)_35%,transparent)]"
              style={{ opacity: dimmed ? 0.4 : 1 }}
              onMouseEnter={() => setActiveKey(point.key)}
              onFocus={() => setActiveKey(point.key)}
              aria-label={`${label}. ${primaryLabel}: ${point.primaryDisplay ?? point.primary}. ${secondaryLabel}: ${point.secondaryDisplay ?? point.secondary}`}
            >
              {isActive ? (
                <span className="chart-tooltip absolute top-0 z-10 max-w-[9rem] -translate-y-1 truncate rounded-md border border-border/70 bg-card/95 px-1.5 py-0.5 text-[10px] font-medium text-foreground shadow-sm backdrop-blur-sm">
                  {point.primaryDisplay ?? point.primary} /{" "}
                  {point.secondaryDisplay ?? point.secondary}
                </span>
              ) : null}
              <div className="flex w-full flex-1 items-end justify-center gap-1">
                <div
                  className="chart-bar-rise w-[42%] rounded-t-md transition-transform duration-200 group-hover:scale-y-105 group-focus-visible:scale-y-105"
                  style={{
                    height: `${primaryH}%`,
                    opacity: point.primary <= 0 ? 0.2 : 1,
                    background: `linear-gradient(180deg, color-mix(in oklch, ${primaryColor} 85%, white), ${primaryColor})`,
                    boxShadow: isActive
                      ? `0 0 12px color-mix(in oklch, ${primaryColor} 35%, transparent)`
                      : undefined,
                  }}
                />
                <div
                  className="chart-bar-rise w-[42%] rounded-t-md transition-transform duration-200 group-hover:scale-y-105 group-focus-visible:scale-y-105"
                  style={{
                    height: `${secondaryH}%`,
                    opacity: point.secondary <= 0 ? 0.2 : 1,
                    background: `linear-gradient(180deg, color-mix(in oklch, ${secondaryColor} 85%, white), ${secondaryColor})`,
                    boxShadow: isActive
                      ? `0 0 12px color-mix(in oklch, ${secondaryColor} 35%, transparent)`
                      : undefined,
                  }}
                />
              </div>
              <span
                className={`max-w-full truncate text-[10px] sm:text-xs ${
                  isActive
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </figure>
  );
}
