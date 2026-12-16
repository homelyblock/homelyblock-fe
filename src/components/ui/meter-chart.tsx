/**
 * Compatibility wrappers around the shared chart kit.
 * Prefer importing from `@/components/ui/charts` for new work.
 */
import { ColumnChart } from "@/components/ui/charts/column-chart";
import { HorizontalBars } from "@/components/ui/charts/horizontal-bars";

function monthKey(month: string) {
  return month;
}

export function MeterList({
  caption,
  items,
}: {
  caption: string;
  items: Array<{ key: string; label: string; value: number; display: string }>;
}) {
  return <HorizontalBars caption={caption} items={items} />;
}

export function MonthColumns({
  caption,
  points,
  locale,
  seriesLabel: _seriesLabel,
  emptyLabel,
  tone = "primary",
}: {
  caption: string;
  points: Array<{ month: string; value: number; display?: string }>;
  locale: string;
  seriesLabel: string;
  emptyLabel?: string;
  tone?: "primary" | "accent";
}) {
  return (
    <ColumnChart
      caption={caption}
      locale={locale}
      emptyLabel={emptyLabel}
      toneIndex={tone === "accent" ? 2 : 0}
      points={points.map((point) => ({
        key: monthKey(point.month),
        month: point.month,
        value: point.value,
        display: point.display,
      }))}
    />
  );
}
