import Link from "next/link";
import type { ReactNode } from "react";

type MetricProps = {
  label: string;
  value: string | number;
  hint?: string;
};

export function Metric({ label, value, hint }: MetricProps) {
  return (
    <div className="metric-tile">
      <p className="type-caption text-muted-foreground">{label}</p>
      <p className="type-metric mt-1 text-foreground">{value}</p>
      {hint ? <p className="type-caption mt-1 font-normal text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

type LinkMetricProps = MetricProps & {
  href: string;
  emphasize?: boolean;
};

export function LinkMetric({ label, value, hint, href, emphasize }: LinkMetricProps) {
  return (
    <Link
      href={href}
      className="metric-tile block transition-colors hover:bg-muted/50"
      style={
        emphasize
          ? { background: "var(--theme-attention-soft)" }
          : undefined
      }
    >
      <p className="type-caption text-muted-foreground">{label}</p>
      <p
        className={`type-metric mt-1 ${
          emphasize ? "text-[var(--theme-attention)]" : "text-foreground"
        }`}
      >
        {value}
      </p>
      {hint ? <p className="type-caption mt-1 font-normal text-muted-foreground">{hint}</p> : null}
    </Link>
  );
}

type SectionProps = {
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
  className?: string;
};

export function DashboardSection({ title, action, children, className }: SectionProps) {
  return (
    <section className={`min-w-0 space-y-3 ${className ?? ""}`}>
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="type-section min-w-0 text-foreground">{title}</h2>
        {action ? (
          <Link
            href={action.href}
            className="shrink-0 whitespace-nowrap text-sm font-medium text-primary hover:underline"
          >
            {action.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function RecordLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="list-row block px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/50 sm:px-3.5"
    >
      {children}
    </Link>
  );
}
