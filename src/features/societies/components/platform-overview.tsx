"use client";

import { useQuery } from "@tanstack/react-query";
import { MonthColumns } from "@/components/ui/meter-chart";
import { fetchPlatformStats } from "@/features/marketing/platform-stats";
import { useI18n } from "@/i18n/provider";

export function PlatformOverview() {
  const { t, intl } = useI18n();
  const query = useQuery({
    queryKey: ["platform-stats"],
    queryFn: fetchPlatformStats,
    staleTime: 60_000,
  });
  const monthly = query.data?.monthly ?? [];
  const stats = query.data;

  return (
    <section className="min-w-0 space-y-3" aria-busy={query.isLoading}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {t("shell.platformCharts")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("shell.platformChartsBody")}</p>
      </div>
      {query.isError ? (
        <p className="text-sm text-muted-foreground">{t("shell.platformChartsUnavailable")}</p>
      ) : (
        <>
          <dl className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label={t("shell.platformSocieties")} value={stats?.societies} />
            <Stat label={t("shell.platformPeople")} value={stats?.profiles} />
            <Stat label={t("shell.platformHomes")} value={stats?.units} />
            <Stat label={t("shell.platformMemberships")} value={stats?.memberships} />
          </dl>
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            <div className="chart-card">
              <MonthColumns
                caption={t("shell.platformActivity")}
                seriesLabel={t("shell.platformActivity")}
                emptyLabel={t("dashboard.chartEmpty")}
                tone="accent"
                locale={intl}
                points={monthly.map((point) => ({
                  month: point.month,
                  value: point.activity,
                }))}
              />
            </div>
            <div className="chart-card">
              <MonthColumns
                caption={t("shell.platformNewSocieties")}
                seriesLabel={t("shell.platformNewSocieties")}
                emptyLabel={t("dashboard.chartEmpty")}
                locale={intl}
                points={monthly.map((point) => ({
                  month: point.month,
                  value: point.societies,
                }))}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="metric-tile min-w-0">
      <dt className="type-caption text-muted-foreground">{label}</dt>
      <dd className="type-metric mt-1 text-foreground">
        {value === undefined ? "…" : value}
      </dd>
    </div>
  );
}
