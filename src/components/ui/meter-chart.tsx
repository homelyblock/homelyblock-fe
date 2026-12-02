function monthLabel(month: string, locale: string) {
  const [year, mon] = month.split("-");
  const date = new Date(Date.UTC(Number(year), Number(mon) - 1, 1));
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleString(locale, { month: "short", timeZone: "UTC" });
}

export function MeterList({
  caption,
  items,
}: {
  caption: string;
  items: Array<{ key: string; label: string; value: number; display: string }>;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="min-w-0 space-y-2.5" aria-label={caption}>
      {items.map((item) => {
        const width = item.value <= 0 ? 0 : Math.max(6, (item.value / max) * 100);
        return (
          <li key={item.key} className="min-w-0">
            <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 text-foreground">{item.label}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{item.display}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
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
}: {
  caption: string;
  points: Array<{ month: string; value: number; display?: string }>;
  locale: string;
  seriesLabel: string;
}) {
  const max = Math.max(1, ...points.map((point) => point.value));
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-xs font-medium text-muted-foreground">{seriesLabel}</figcaption>
      <div className="flex min-w-0 items-end gap-1 sm:gap-2" role="img" aria-label={caption}>
        {points.map((point) => {
          const height = point.value <= 0 ? 0 : Math.max(4, (point.value / max) * 100);
          const label = monthLabel(point.month, locale);
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div className="flex h-24 w-full items-end sm:h-28">
                <div
                  className="w-full rounded-t bg-primary"
                  style={{ height: `${height}%` }}
                  title={`${label}: ${point.display ?? point.value}`}
                />
              </div>
              <span className="max-w-full truncate text-[10px] text-muted-foreground sm:text-xs">
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
