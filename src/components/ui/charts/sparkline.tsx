"use client";

import { useId } from "react";
import { cn } from "cn";
import { chartTone } from "./tokens";

type SparklineProps = {
  values: number[];
  toneIndex?: number;
  className?: string;
  label?: string;
};

export function Sparkline({
  values,
  toneIndex = 0,
  className,
  label = "Trend",
}: SparklineProps) {
  const gid = useId().replace(/:/g, "");
  const width = 72;
  const height = 28;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const range = Math.max(1, max - min);
  const color = chartTone(toneIndex);
  const coords = values.map((value, index) => {
    const x =
      values.length <= 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - ((value - min) / range) * (height - 4) - 2;
    return { x, y };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(" ");
  const last = coords[coords.length - 1];
  const area =
    coords.length === 0
      ? ""
      : `M ${coords[0]!.x},${height} L ${coords.map((p) => `${p.x},${p.y}`).join(" L ")} L ${coords[coords.length - 1]!.x},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className ?? "h-7 w-16"}
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={`spark-fill-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area ? <path d={area} fill={`url(#spark-fill-${gid})`} /> : null}
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={line}
      />
      {last ? (
        <circle
          cx={last.x}
          cy={last.y}
          r="2.5"
          fill="var(--theme-surface)"
          stroke={color}
          strokeWidth="1.75"
          className="chart-spark-pulse"
        />
      ) : null}
    </svg>
  );
}

type SparkStatProps = {
  label: string;
  value: string | number;
  values?: number[];
  toneIndex?: number;
  hint?: string;
};

export function SparkStat({
  label,
  value,
  values,
  toneIndex = 0,
  hint,
}: SparkStatProps) {
  const color = chartTone(toneIndex);
  return (
    <div
      className={cn(
        "metric-tile chart-spark-stat relative overflow-hidden transition-[transform,box-shadow,border-color] duration-200",
        "hover:-translate-y-0.5 hover:border-[color-mix(in_oklch,var(--theme-primary)_28%,var(--theme-border))] hover:shadow-[0_10px_28px_oklch(0_0_0/0.08)]",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-90"
        style={{
          background: `radial-gradient(120% 90% at 100% 0%, color-mix(in oklch, ${color} 18%, transparent), transparent)`,
        }}
      />
      <div className="relative z-[1] flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="type-caption text-muted-foreground">{label}</p>
          <p className="type-metric mt-1 text-foreground">{value}</p>
          {hint ? (
            <p className="type-caption mt-1 font-normal text-muted-foreground">
              {hint}
            </p>
          ) : null}
        </div>
        {values && values.length > 1 ? (
          <Sparkline values={values} toneIndex={toneIndex} label={label} />
        ) : (
          <span
            aria-hidden
            className="mt-1 size-2.5 shrink-0 rounded-full"
            style={{
              background: color,
              boxShadow: `0 0 0 4px color-mix(in oklch, ${color} 22%, transparent)`,
            }}
          />
        )}
      </div>
    </div>
  );
}
