/** Theme-linked chart colors (avoid hard-coded purple palettes). */
export const CHART_TONES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export type ChartTone = (typeof CHART_TONES)[number] | string;

export function chartTone(index: number): string {
  return CHART_TONES[index % CHART_TONES.length]!;
}

export function monthShortLabel(month: string, locale: string) {
  const [year, mon] = month.split("-");
  const date = new Date(Date.UTC(Number(year), Number(mon) - 1, 1));
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleString(locale, { month: "short", timeZone: "UTC" });
}
