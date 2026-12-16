"use client";

import { useState } from "react";
import { chartTone } from "./tokens";

export type BarItem = {
  key: string;
  label: string;
  value: number;
  display?: string;
  color?: string;
};

type HorizontalBarsProps = {
  items: BarItem[];
  caption: string;
};

export function HorizontalBars({ items, caption }: HorizontalBarsProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <ul className="min-w-0 space-y-2.5" aria-label={caption}>
      {items.map((item, index) => {
        const width = item.value <= 0 ? 0 : Math.max(8, (item.value / max) * 100);
        const color = item.color ?? chartTone(index);
        const isActive = activeKey === item.key;
        const dimmed = activeKey != null && !isActive;
        return (
          <li key={item.key} className="min-w-0">
            <button
              type="button"
              className="w-full min-w-0 rounded-lg px-1 py-1 text-left transition-opacity outline-none hover:bg-muted/40 focus-visible:bg-muted/40"
              style={{ opacity: dimmed ? 0.45 : 1 }}
              onMouseEnter={() => setActiveKey(item.key)}
              onMouseLeave={() => setActiveKey(null)}
              onFocus={() => setActiveKey(item.key)}
              onBlur={() => setActiveKey(null)}
            >
              <div className="mb-1.5 flex min-w-0 items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-foreground">{item.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-foreground">
                  {item.display ?? item.value}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_oklch,var(--theme-surface-muted)_85%,var(--theme-border))]">
                <div
                  className="chart-bar-fill h-full rounded-full transition-[filter,width] duration-200"
                  style={{
                    width: `${width}%`,
                    background: `linear-gradient(90deg, ${color}, color-mix(in oklch, ${color} 70%, white))`,
                    boxShadow: isActive
                      ? `0 0 10px color-mix(in oklch, ${color} 40%, transparent)`
                      : undefined,
                  }}
                />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
