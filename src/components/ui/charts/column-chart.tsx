"use client";

import { useState } from "react";
import { chartTone, monthShortLabel } from "./tokens";

export type ColumnPoint = {
  key: string;
  label?: string;
  month?: string;
  value: number;
  display?: string;
};

type ColumnChartProps = {
  points: ColumnPoint[];
  caption: string;
  locale?: string;
  emptyLabel?: string;
  toneIndex?: number;
  height?: number;
};

export function ColumnChart({
  points,
  caption,
  locale = "en",
  emptyLabel,
  toneIndex = 0,
  height = 140,
}: ColumnChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const max = Math.max(1, ...points.map((point) => point.value));
  const empty = points.length > 0 && points.every((point) => point.value <= 0);
  const color = chartTone(toneIndex);

  return (
    <figure className="min-w-0">
      {empty && emptyLabel ? (
        <p className="mb-2 text-xs text-muted-foreground">{emptyLabel}</p>
      ) : null}
      <div
        className="flex min-w-0 items-end gap-1.5 sm:gap-2.5"
        role="img"
        aria-label={caption}
        style={{ height }}
        onMouseLeave={() => setActiveKey(null)}
      >
        {points.map((point) => {
          const barHeight =
            point.value <= 0 ? 4 : Math.max(10, (point.value / max) * 100);
          const label =
            point.label ??
            (point.month ? monthShortLabel(point.month, locale) : point.key);
          const tip = `${label}: ${point.display ?? point.value}`;
          const isActive = activeKey === point.key;
          const dimmed = activeKey != null && !isActive;
          return (
            <button
              key={point.key}
              type="button"
              className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 rounded-lg outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-[color-mix(in_oklch,var(--theme-primary)_35%,transparent)]"
              style={{ opacity: dimmed ? 0.4 : 1 }}
              title={tip}
              aria-label={tip}
              onMouseEnter={() => setActiveKey(point.key)}
              onFocus={() => setActiveKey(point.key)}
            >
              {isActive && point.value > 0 ? (
                <span className="chart-tooltip absolute top-0 z-10 -translate-y-1 rounded-md border border-border/70 bg-card/95 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-foreground shadow-sm backdrop-blur-sm">
                  {point.display ?? point.value}
                </span>
              ) : (
                <span className="max-w-full truncate text-[10px] font-medium tabular-nums text-muted-foreground sm:text-[11px]">
                  {point.value > 0 ? (point.display ?? point.value) : ""}
                </span>
              )}
              <div className="flex w-full flex-1 items-end">
                <div
                  className="chart-bar-rise w-full rounded-t-lg transition-transform duration-200 group-hover:scale-y-105 group-focus-visible:scale-y-105"
                  style={{
                    height: `${barHeight}%`,
                    opacity: point.value <= 0 ? 0.2 : 1,
                    background: `linear-gradient(180deg, color-mix(in oklch, ${color} 88%, white), ${color})`,
                    boxShadow: isActive
                      ? `0 0 14px color-mix(in oklch, ${color} 40%, transparent)`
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
