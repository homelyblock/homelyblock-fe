"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Building2,
  CircleDollarSign,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  AreaChart,
  ChartCard,
  ColumnChart,
  DonutChart,
  DualColumnChart,
  HorizontalBars,
  SparkStat,
} from "@/components/ui/charts";
import { LoadingSkeleton } from "@/components/layout/status-views";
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

  if (query.isLoading) {
    return (
      <section className="min-w-0 space-y-3" aria-busy>
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {t("shell.platformCharts")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("shell.platformChartsBody")}
          </p>
        </div>
        <LoadingSkeleton label={t("common.loading")} variant="dashboard" />
      </section>
    );
  }

  const volumeSlices = [
    {
      key: "notices",
      label: t("landing.pulseNotices"),
      value: stats?.noticesPublished ?? 0,
      display: String(stats?.noticesPublished ?? 0),
    },
    {
      key: "visitors",
      label: t("landing.pulseVisitors"),
      value: stats?.visitorsHandled ?? 0,
      display: String(stats?.visitorsHandled ?? 0),
    },
    {
      key: "payments",
      label: t("landing.pulsePayments"),
      value: stats?.paymentsRecorded ?? 0,
      display: String(stats?.paymentsRecorded ?? 0),
    },
  ].filter((item) => item.value > 0);

  return (
    <section className="min-w-0 space-y-4" aria-busy={query.isFetching}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {t("shell.platformCharts")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("shell.platformChartsBody")}
        </p>
      </div>
      {query.isError ? (
        <p className="text-sm text-muted-foreground">
          {t("shell.platformChartsUnavailable")}
        </p>
      ) : (
        <>
          <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
            <SparkStat
              label={t("shell.platformSocieties")}
              value={stats?.societies ?? "…"}
              values={monthly.map((point) => point.societies)}
              toneIndex={0}
            />
            <SparkStat
              label={t("shell.platformPeople")}
              value={stats?.profiles ?? "…"}
              values={monthly.map((point) => point.profiles)}
              toneIndex={2}
            />
            <SparkStat
              label={t("shell.platformHomes")}
              value={stats?.units ?? "…"}
              values={monthly.map((point) => point.buildings)}
              toneIndex={3}
            />
            <SparkStat
              label={t("shell.platformMemberships")}
              value={stats?.memberships ?? "…"}
              values={monthly.map((point) => point.activity)}
              toneIndex={1}
            />
          </div>

          <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ChartCard
              title={t("shell.platformActivity")}
              icon={<Activity aria-hidden strokeWidth={2.25} />}
              accent="info"
              className="h-full"
            >
              <AreaChart
                caption={t("shell.platformActivity")}
                locale={intl}
                emptyLabel={t("dashboard.chartEmpty")}
                toneIndex={2}
                height={140}
                points={monthly.map((point) => ({
                  key: point.month,
                  month: point.month,
                  value: point.activity,
                }))}
              />
            </ChartCard>

            <ChartCard
              title={t("shell.platformNewSocieties")}
              icon={<Building2 aria-hidden strokeWidth={2.25} />}
              accent="primary"
              className="h-full"
            >
              <ColumnChart
                caption={t("shell.platformNewSocieties")}
                locale={intl}
                emptyLabel={t("dashboard.chartEmpty")}
                toneIndex={0}
                height={140}
                points={monthly.map((point) => ({
                  key: point.month,
                  month: point.month,
                  value: point.societies,
                }))}
              />
            </ChartCard>

            <ChartCard
              title={t("shell.platformVolume")}
              description={t("shell.platformVolumeHelp")}
              icon={<CircleDollarSign aria-hidden strokeWidth={2.25} />}
              accent="success"
              className="h-full"
            >
              {volumeSlices.length > 0 ? (
                <div className="space-y-3">
                  <DonutChart
                    compact
                    size={140}
                    caption={t("shell.platformVolume")}
                    centerLabel={t("landing.pulseActivityMonth")}
                    centerValue={String(stats?.activityThisMonth ?? 0)}
                    items={volumeSlices}
                  />
                  <HorizontalBars
                    caption={t("shell.platformVolume")}
                    items={volumeSlices}
                  />
                </div>
              ) : (
                <p className="py-6 text-sm text-muted-foreground">
                  {t("dashboard.chartEmpty")}
                </p>
              )}
            </ChartCard>

            <ChartCard
              title={t("shell.platformPeople")}
              description={t("dashboard.chartMonths")}
              icon={<Users aria-hidden strokeWidth={2.25} />}
              accent="warning"
              className="h-full"
            >
              <DualColumnChart
                caption={t("shell.platformPeople")}
                locale={intl}
                emptyLabel={t("dashboard.chartEmpty")}
                primaryLabel={t("shell.platformPeople")}
                secondaryLabel={t("shell.platformNewSocieties")}
                height={160}
                points={monthly.map((point) => ({
                  key: point.month,
                  month: point.month,
                  primary: point.profiles,
                  secondary: point.societies,
                }))}
              />
            </ChartCard>
          </div>

          <ChartCard
            title={t("shell.platformHomes")}
            description={t("dashboard.chartMonths")}
            icon={<TrendingUp aria-hidden strokeWidth={2.25} />}
            accent="info"
          >
            <DualColumnChart
              caption={t("shell.platformHomes")}
              locale={intl}
              emptyLabel={t("dashboard.chartEmpty")}
              primaryLabel={t("shell.platformActivity")}
              secondaryLabel={t("shell.platformHomes")}
              height={160}
              points={monthly.map((point) => ({
                key: point.month,
                month: point.month,
                primary: point.activity,
                secondary: point.buildings,
              }))}
            />
          </ChartCard>
        </>
      )}
    </section>
  );
}
