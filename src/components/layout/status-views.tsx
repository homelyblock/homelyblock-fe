import type { ReactNode } from "react";

type LoadingSkeletonProps = {
  label: string;
  /** Dashboard metric grid (default) or compact list rows. */
  variant?: "dashboard" | "list";
};

export function LoadingSkeleton({
  label,
  variant = "dashboard",
}: LoadingSkeletonProps) {
  if (variant === "list") {
    return (
      <div
        className="overflow-hidden rounded-2xl border border-border/70 bg-card"
        role="status"
        aria-label={label}
      >
        <div className="animate-pulse divide-y divide-border/50">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-2.5 px-3 py-2.5"
            >
              <div className="size-4 shrink-0 rounded-full bg-muted" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="h-3.5 w-[55%] rounded bg-muted" />
                <div className="h-2.5 w-[32%] rounded bg-muted/70" />
              </div>
              <div className="size-9 shrink-0 rounded-full bg-muted/80" />
              <div className="size-8 shrink-0 rounded-full bg-muted/60" />
            </div>
          ))}
        </div>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div className="animate-pulse space-y-4" role="status" aria-label={label}>
      <div className="h-7 w-48 rounded-md bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-20 rounded-xl bg-muted/80" />
        ))}
      </div>
      <div className="h-28 rounded-xl bg-muted/80" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="surface-card px-5 py-9 text-center sm:px-6 sm:py-10">
      <span aria-hidden className="icon-tile mx-auto mb-3">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1Z" strokeLinejoin="round" />
        </svg>
      </span>
      <p className="text-base font-semibold tracking-tight text-foreground">{title}</p>
      {description ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function QueryError({
  message,
  onRetry,
  retryLabel,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="inline-alert"
    >
      <p>{message}</p>
      {onRetry ? (
        <button
          type="button"
          className="mt-2 inline-flex min-h-11 items-center font-medium underline underline-offset-2 md:min-h-0"
          onClick={onRetry}
        >
          {retryLabel ?? "Try again"}
        </button>
      ) : null}
    </div>
  );
}

export function StatusPage({
  code,
  title,
  description,
  children,
}: {
  code: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-background px-6 py-16">
      <div className="motion-rise w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-sm">
        <p className="text-sm font-medium text-muted-foreground">{code}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
        {children ? <div className="mt-6 flex flex-wrap gap-3">{children}</div> : null}
      </div>
    </main>
  );
}
