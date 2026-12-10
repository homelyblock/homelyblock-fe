function monthLabel(month: string, locale: string) {
  const [year, mon] = month.split("-");
  const date = new Date(Date.UTC(Number(year), Number(mon) - 1, 1));
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleString(locale, { month: "short", timeZone: "UTC" });
}

const barTones = {
  primary: "bg-[var(--theme-primary)]",
  accent: "bg-[var(--theme-accent-strong)]",
} as const;

export function MeterList({
  caption,
  items,
}: {
  caption: string;
  items: Array<{ key: string; label: string; value: number; display: string }>;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="min-w-0 space-y-3.5" aria-label={caption}>
      {items.map((item) => {
        const width = item.value <= 0 ? 0 : Math.max(6, (item.value / max) * 100);
        return (
          <li key={item.key} className="min-w-0">
            <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 text-foreground">{item.label}</span>
              <span className="type-metric shrink-0 text-sm font-semibold text-foreground">
                {item.display}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--theme-sage)_80%,var(--theme-surface))]" aria-hidden>
              <div
                className={`h-full rounded-full ${barTones.primary}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function MonthColumns({
  caption,
  points,
  locale,
  seriesLabel,
  emptyLabel,
  tone = "primary",
}: {
  caption: string;
  points: Array<{ month: string; value: number; display?: string }>;
  locale: string;
  seriesLabel: string;
  emptyLabel?: string;
  tone?: keyof typeof barTones;
}) {
  const max = Math.max(1, ...points.map((point) => point.value));
  const empty = points.length > 0 && points.every((point) => point.value <= 0);
  return (
    <figure className="min-w-0">
      <figcaption className="mb-3 text-xs font-medium text-muted-foreground">{seriesLabel}</figcaption>
      {empty && emptyLabel ? (
        <p className="mb-2 text-xs text-muted-foreground">{emptyLabel}</p>
      ) : null}
      <div className="flex min-w-0 items-end gap-1.5 sm:gap-3" role="img" aria-label={caption}>
        {points.map((point) => {
          const height = point.value <= 0 ? 4 : Math.max(12, (point.value / max) * 100);
          const label = monthLabel(point.month, locale);
          const tip = `${label}: ${point.display ?? point.value}`;
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="max-w-full truncate text-[11px] font-medium tabular-nums text-foreground">
                {point.value > 0 ? (point.display ?? point.value) : ""}
              </span>
              <div className="flex h-28 w-full items-end sm:h-32" title={tip}>
                <div
                  className={`w-full rounded-t-xl ${barTones[tone]}`}
                  style={{
                    height: `${height}%`,
                    opacity: point.value <= 0 ? 0.18 : 1,
                  }}
                />
              </div>
              <span className="max-w-full truncate text-xs text-muted-foreground">
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
