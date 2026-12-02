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
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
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
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={`mt-1 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${
          emphasize ? "text-[var(--theme-attention)]" : "text-foreground"
        }`}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </Link>
  );
}

type SectionProps = {
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
};

export function DashboardSection({ title, action, children }: SectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        {action ? (
          <Link href={action.href} className="text-sm font-medium text-primary hover:underline">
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
