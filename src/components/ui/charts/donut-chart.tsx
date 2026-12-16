"use client";

import { useId, useState } from "react";
import { chartTone } from "./tokens";

export type DonutSlice = {
  key: string;
  label: string;
  value: number;
  display?: string;
  color?: string;
};

type DonutChartProps = {
  items: DonutSlice[];
  centerLabel?: string;
  centerValue?: string;
  caption: string;
  size?: number;
  /** Stack legend under the ring (better for narrow one-row cards). */
  compact?: boolean;
};

function polar(cx: number, cy: number, r: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polar(cx, cy, r, endAngle);
  const end = polar(cx, cy, r, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`;
}

export function DonutChart({
  items,
  centerLabel,
  centerValue,
  caption,
  size = 168,
  compact = false,
}: DonutChartProps) {
  const filterId = useId().replace(/:/g, "");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.36;
  const stroke = size * 0.14;

  let angle = 0;
  const slices =
    total <= 0
      ? []
      : items
          .filter((item) => item.value > 0)
          .map((item, index) => {
            const sweep = (item.value / total) * 360;
            const start = angle;
            const end = angle + Math.max(sweep, 0.8);
            angle = end;
            return {
              ...item,
              start,
              end,
              color: item.color ?? chartTone(index),
              pct: Math.round((item.value / total) * 100),
            };
          });

  const active =
    slices.find((slice) => slice.key === activeKey) ??
    items.find((item) => item.key === activeKey) ??
    null;
  const shownValue = active
    ? (active.display ?? String(active.value))
    : centerValue;
  const shownLabel = active ? active.label : centerLabel;
  const shownPct =
    active && "pct" in active && typeof active.pct === "number"
      ? active.pct
      : null;

  return (
    <div
      className={
        compact
          ? "flex min-w-0 flex-col items-center gap-3"
          : "flex min-w-0 flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5"
      }
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="chart-draw size-full overflow-visible"
          role="img"
          aria-label={caption}
        >
          <defs>
            <filter
              id={`donut-glow-${filterId}`}
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="3"
                floodColor="currentColor"
                floodOpacity="0.35"
              />
            </filter>
          </defs>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="color-mix(in oklch, var(--theme-border) 70%, transparent)"
            strokeWidth={stroke}
          />
          {slices.length === 0 ? null : slices.length === 1 ? (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={slices[0]!.color}
              strokeWidth={
                activeKey === slices[0]!.key ? stroke * 1.18 : stroke
              }
              strokeLinecap="round"
              className="chart-slice cursor-pointer transition-[stroke-width] duration-200"
              style={{
                color: slices[0]!.color,
                filter:
                  activeKey === slices[0]!.key
                    ? `url(#donut-glow-${filterId})`
                    : undefined,
              }}
              onMouseEnter={() => setActiveKey(slices[0]!.key)}
              onMouseLeave={() => setActiveKey(null)}
              onFocus={() => setActiveKey(slices[0]!.key)}
              onBlur={() => setActiveKey(null)}
              tabIndex={0}
            >
              <title>
                {slices[0]!.label}: {slices[0]!.display ?? slices[0]!.value}
              </title>
            </circle>
          ) : (
            slices.map((slice) => {
              const isActive = activeKey === slice.key;
              const dimmed = activeKey != null && !isActive;
              return (
                <path
                  key={slice.key}
                  d={arcPath(cx, cy, radius, slice.start, slice.end)}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isActive ? stroke * 1.22 : stroke}
                  strokeLinecap="butt"
                  className="chart-slice cursor-pointer transition-[stroke-width,opacity] duration-200 outline-none"
                  style={{
                    color: slice.color,
                    opacity: dimmed ? 0.28 : 1,
                    filter: isActive
                      ? `url(#donut-glow-${filterId})`
                      : undefined,
                  }}
                  tabIndex={0}
                  onMouseEnter={() => setActiveKey(slice.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onFocus={() => setActiveKey(slice.key)}
                  onBlur={() => setActiveKey(null)}
                >
                  <title>
                    {slice.label}: {slice.display ?? slice.value} ({slice.pct}%)
                  </title>
                </path>
              );
            })
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center transition-opacity">
          {shownValue ? (
            <p className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
              {shownValue}
            </p>
          ) : null}
          {shownLabel ? (
            <p className="max-w-[6.5rem] text-[11px] text-muted-foreground">
              {shownLabel}
              {shownPct != null ? ` · ${shownPct}%` : ""}
            </p>
          ) : null}
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-1.5" aria-label={caption}>
        {items.map((item, index) => {
          const color = item.color ?? chartTone(index);
          const isActive = activeKey === item.key;
          const dimmed = activeKey != null && !isActive;
          return (
            <li key={item.key}>
              <button
                type="button"
                className="flex w-full min-w-0 items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                style={{ opacity: dimmed ? 0.45 : 1 }}
                onMouseEnter={() => setActiveKey(item.key)}
                onMouseLeave={() => setActiveKey(null)}
                onFocus={() => setActiveKey(item.key)}
                onBlur={() => setActiveKey(null)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full ring-2 ring-transparent transition-[box-shadow,transform] duration-200"
                    style={{
                      background: color,
                      transform: isActive ? "scale(1.25)" : undefined,
                      boxShadow: isActive
                        ? `0 0 0 3px color-mix(in oklch, ${color} 28%, transparent)`
                        : undefined,
                    }}
                  />
                  <span className="truncate text-foreground">{item.label}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-foreground">
                  {item.display ?? item.value}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
