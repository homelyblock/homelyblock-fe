"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/provider";
import { formatStatus, statusTone, type StatusTone } from "./status-tone";

const tones: Record<StatusTone, string> = {
  neutral: "bg-muted text-foreground before:bg-muted-foreground",
  success:
    "bg-[color-mix(in_srgb,var(--theme-success)_14%,var(--theme-surface))] text-foreground before:bg-[var(--theme-success)]",
  warning:
    "bg-[color-mix(in_srgb,var(--theme-warning)_16%,var(--theme-surface))] text-foreground before:bg-[var(--theme-warning)]",
  danger:
    "bg-[color-mix(in_srgb,var(--theme-danger)_14%,var(--theme-surface))] text-foreground before:bg-[var(--theme-danger)]",
  info: "bg-[color-mix(in_srgb,var(--theme-info)_14%,var(--theme-surface))] text-foreground before:bg-[var(--theme-info)]",
};

const badgeClass =
  "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide before:size-1.5 before:shrink-0 before:rounded-full before:content-['']";

type StatusBadgeProps = {
  value: string;
  tone?: StatusTone;
};

export function StatusBadge({ value, tone }: StatusBadgeProps) {
  const { t } = useI18n();
  const resolved = tone ?? statusTone(value);
  const normalized = value.trim().toUpperCase().replaceAll(" ", "_");
  const key = `status.${normalized}`;
  const translated = t(key);
  return (
    <span
      className={`${badgeClass} ${tones[resolved]}`}
    >
      {translated === key ? formatStatus(value) : translated}
    </span>
  );
}

type BadgeProps = {
  children: ReactNode;
  tone?: StatusTone;
};

export function Badge({ children, tone = "neutral" }: BadgeProps) {
  return (
    <span
      className={`${badgeClass} ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
