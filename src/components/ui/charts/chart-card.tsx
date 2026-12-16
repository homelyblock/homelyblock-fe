import type { ReactNode } from "react";
import { cn } from "cn";

type ChartCardProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Soft decorative wash behind the chart. */
  accent?: "primary" | "info" | "success" | "warning" | "none";
};

const accentWash: Record<NonNullable<ChartCardProps["accent"]>, string> = {
  none: "",
  primary:
    "before:absolute before:inset-x-0 before:top-0 before:h-28 before:bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklch,var(--theme-primary)_18%,transparent),transparent)]",
  info: "before:absolute before:inset-x-0 before:top-0 before:h-28 before:bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklch,var(--theme-info)_18%,transparent),transparent)]",
  success:
    "before:absolute before:inset-x-0 before:top-0 before:h-28 before:bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklch,var(--theme-success)_18%,transparent),transparent)]",
  warning:
    "before:absolute before:inset-x-0 before:top-0 before:h-28 before:bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklch,var(--theme-warning)_20%,transparent),transparent)]",
};

const accentIcon: Record<NonNullable<ChartCardProps["accent"]>, string> = {
  none: "bg-muted text-foreground",
  primary:
    "bg-[color-mix(in_oklch,var(--theme-primary)_14%,var(--theme-surface))] text-[var(--theme-primary)]",
  info: "bg-[color-mix(in_oklch,var(--theme-info)_14%,var(--theme-surface))] text-[var(--theme-info)]",
  success:
    "bg-[color-mix(in_oklch,var(--theme-success)_14%,var(--theme-surface))] text-[var(--theme-success)]",
  warning:
    "bg-[color-mix(in_oklch,var(--theme-warning)_16%,var(--theme-surface))] text-[var(--theme-warning)]",
};

export function ChartCard({
  title,
  description,
  icon,
  action,
  children,
  className,
  accent = "primary",
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "chart-card chart-card-interactive relative overflow-hidden",
        accentWash[accent],
        className,
      )}
    >
      <div className="relative z-[1] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {icon ? (
              <span
                className={cn(
                  "inline-flex size-8 shrink-0 items-center justify-center rounded-xl [&_svg]:size-4",
                  accentIcon[accent],
                )}
              >
                {icon}
              </span>
            ) : null}
            <h3 className="type-section text-foreground">{title}</h3>
          </div>
          {description ? (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="relative z-[1] mt-4">{children}</div>
    </section>
  );
}
