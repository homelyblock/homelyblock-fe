"use client";

import { useId, useState } from "react";
import { chartTone, monthShortLabel } from "./tokens";

export type AreaPoint = {
  key: string;
  month?: string;
  label?: string;
  value: number;
  display?: string;
};

type AreaChartProps = {
  points: AreaPoint[];
  caption: string;
  locale?: string;
  emptyLabel?: string;
  toneIndex?: number;
  height?: number;
};

export function AreaChart({
  points,
  caption,
  locale = "en",
  emptyLabel,
  toneIndex = 0,
  height = 160,
}: AreaChartProps) {
  const glowId = useId().replace(/:/g, "");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const width = 320;
  const padX = 8;
  const padTop = 16;
  const padBottom = 28;
  const chartH = height - padTop - padBottom;
  const chartW = width - padX * 2;
  const max = Math.max(1, ...points.map((point) => point.value));
  const empty = points.length > 0 && points.every((point) => point.value <= 0);
  const color = chartTone(toneIndex);
  const gradientId = `area-fill-${toneIndex}-${points.length}-${glowId}`;

  const coords = points.map((point, index) => {
    const x =
      points.length <= 1
        ? padX + chartW / 2
        : padX + (index / (points.length - 1)) * chartW;
    const y = padTop + chartH - (Math.max(0, point.value) / max) * chartH;
    const label =
      point.label ??
      (point.month ? monthShortLabel(point.month, locale) : point.key);
    return { ...point, x, y, tipLabel: label };
  });

  const active = coords.find((point) => point.key === activeKey) ?? null;

  const line =
    coords.length === 0
      ? ""
      : coords
          .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
          .join(" ");
  const area =
    coords.length === 0
      ? ""
      : `${line} L ${coords[coords.length - 1]!.x} ${padTop + chartH} L ${coords[0]!.x} ${padTop + chartH} Z`;

  return (
    <figure className="min-w-0">
      {empty && emptyLabel ? (
        <p className="mb-2 text-xs text-muted-foreground">{emptyLabel}</p>
      ) : null}
      <div className="relative">
        {active ? (
          <div
            className="chart-tooltip pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-border/70 bg-card/95 px-2 py-1 text-[11px] font-medium text-foreground shadow-md backdrop-blur-sm"
            style={{
              left: `${(active.x / width) * 100}%`,
              top: Math.max(0, active.y - 36),
            }}
          >
            <span className="text-muted-foreground">{active.tipLabel}</span>
            <span className="ml-1.5 tabular-nums">
              {active.display ?? active.value}
            </span>
          </div>
        ) : null}
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart-draw h-auto w-full overflow-visible"
          role="img"
          aria-label={caption}
          onMouseLeave={() => setActiveKey(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.42" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
            <filter
              id={`area-glow-${glowId}`}
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="2.5"
                floodColor={color}
                floodOpacity="0.55"
              />
            </filter>
          </defs>
          {[0.25, 0.5, 0.75].map((step) => (
            <line
              key={step}
              x1={padX}
              x2={width - padX}
              y1={padTop + chartH * (1 - step)}
              y2={padTop + chartH * (1 - step)}
              stroke="color-mix(in oklch, var(--theme-border) 80%, transparent)"
              strokeDasharray="3 5"
              strokeWidth="1"
            />
          ))}
          {area ? <path d={area} fill={`url(#${gradientId})`} /> : null}
          {line ? (
            <path
              d={line}
              fill="none"
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {active ? (
            <line
              x1={active.x}
              x2={active.x}
              y1={padTop}
              y2={padTop + chartH}
              stroke={color}
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeDasharray="3 4"
            />
          ) : null}
          {coords.map((point) => {
            const isActive = activeKey === point.key;
            return (
              <g
                key={point.key}
                className="cursor-pointer"
                onMouseEnter={() => setActiveKey(point.key)}
                onFocus={() => setActiveKey(point.key)}
                tabIndex={0}
                role="button"
                aria-label={`${point.tipLabel}: ${point.display ?? point.value}`}
              >
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={14}
                  fill="transparent"
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isActive ? 5.5 : 3.5}
                  fill="var(--theme-surface)"
                  stroke={color}
                  strokeWidth={isActive ? 2.5 : 2}
                  filter={
                    isActive ? `url(#area-glow-${glowId})` : undefined
                  }
                  className="transition-[r] duration-150"
                />
                <text
                  x={point.x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-[var(--theme-text-secondary)]"
                  fontSize="10"
                  fontWeight={isActive ? 600 : 400}
                >
                  {point.tipLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
