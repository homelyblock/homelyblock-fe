"use client";

import {
  Building2,
  CircleDollarSign,
  MessageSquareWarning,
  TrendingUp,
} from "lucide-react";
import {
  AreaChart,
  ChartCard,
  DonutChart,
  DualColumnChart,
  HorizontalBars,
  SparkStat,
} from "@/components/ui/charts";
import { useI18n } from "@/i18n/provider";
import { formatMoney } from "../links";
import type { AdminDashboard } from "../types";

function asAmount(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function AdminCharts({ data }: { data: AdminDashboard }) {
  const { t, intl } = useI18n();

  const occupancyTotal = Math.max(
    1,
    data.occupancy.occupiedUnits + data.occupancy.vacantUnits,
  );
  const occupancyPct = Math.round(
    (data.occupancy.occupiedUnits / occupancyTotal) * 100,
  );

  const billed = asAmount(data.maintenance.totalBilled);
  const collected = asAmount(data.maintenance.totalCollected);
  const outstanding = asAmount(data.maintenance.totalOutstanding);
  const collectionPct =
    billed > 0 ? Math.round((collected / billed) * 100) : collected > 0 ? 100 : 0;

  const closed = Math.max(
    0,
    data.complaints.total -
      data.complaints.open -
      data.complaints.inProgress -
      data.complaints.resolved,
  );

  const complaintSlices = [
    {
      key: "open",
      label: t("dashboard.open"),
      value: data.complaints.open,
      display: String(data.complaints.open),
    },
    {
      key: "progress",
      label: t("dashboard.inProgress"),
      value: data.complaints.inProgress,
      display: String(data.complaints.inProgress),
    },
    {
      key: "resolved",
      label: t("dashboard.resolved"),
      value: data.complaints.resolved,
      display: String(data.complaints.resolved),
    },
    ...(closed > 0
      ? [
          {
            key: "closed",
            label: t("status.CLOSED"),
            value: closed,
            display: String(closed),
          },
        ]
      : []),
  ];

  const categories = data.complaints.byCategory.filter((item) => item.count > 0);
  const collectedTrend = data.trends.map((point) => asAmount(point.collected));
  const complaintTrend = data.trends.map((point) => point.complaints);
  const visitorTrend = data.trends.map((point) => point.visitors);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="type-section text-foreground">
            {t("dashboard.chartMonths")}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("dashboard.chartCollected")} · {t("dashboard.chartOpened")}
          </p>
        </div>
      </div>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SparkStat
          label={t("dashboard.occupied")}
          value={`${occupancyPct}%`}
          hint={`${data.occupancy.occupiedUnits} / ${occupancyTotal}`}
          toneIndex={0}
        />
        <SparkStat
          label={t("dashboard.collected")}
          value={formatMoney(data.maintenance.totalCollected)}
          hint={`${collectionPct}% ${t("dashboard.billed").toLowerCase()}`}
          values={collectedTrend}
          toneIndex={3}
        />
        <SparkStat
          label={t("dashboard.chartOpened")}
          value={data.complaints.open + data.complaints.inProgress}
          hint={t("dashboard.highOrUrgent") + ` ${data.complaints.highOrUrgent}`}
          values={complaintTrend}
          toneIndex={2}
        />
        <SparkStat
          label={t("dashboard.visitors")}
          value={data.visitors.checkedIn}
          hint={
            data.visitors.pendingApprovals > 0
              ? `${data.visitors.pendingApprovals} pending`
              : undefined
          }
          values={visitorTrend}
          toneIndex={1}
        />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ChartCard
          title={t("dashboard.chartHomes")}
          description={t("dashboard.occupancy")}
          icon={<Building2 aria-hidden strokeWidth={2.25} />}
          accent="primary"
          className="h-full"
        >
          <DonutChart
            compact
            size={144}
            caption={t("dashboard.chartHomes")}
            centerLabel={t("dashboard.occupied")}
            centerValue={`${occupancyPct}%`}
            items={[
              {
                key: "occupied",
                label: t("dashboard.occupied"),
                value: data.occupancy.occupiedUnits,
                display: String(data.occupancy.occupiedUnits),
              },
              {
                key: "vacant",
                label: t("dashboard.vacant"),
                value: data.occupancy.vacantUnits,
                display: String(data.occupancy.vacantUnits),
              },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={t("dashboard.chartMoney")}
          description={t("dashboard.maintenance")}
          icon={<CircleDollarSign aria-hidden strokeWidth={2.25} />}
          accent="success"
          className="h-full"
        >
          <DonutChart
            compact
            size={144}
            caption={t("dashboard.chartMoney")}
            centerLabel={t("dashboard.collected")}
            centerValue={`${collectionPct}%`}
            items={[
              {
                key: "collected",
                label: t("dashboard.collected"),
                value: collected,
                display: formatMoney(data.maintenance.totalCollected),
              },
              {
                key: "outstanding",
                label: t("dashboard.outstanding"),
                value: outstanding,
                display: formatMoney(data.maintenance.totalOutstanding),
              },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={t("dashboard.chartComplaints")}
          description={t("dashboard.chartCategories")}
          icon={<MessageSquareWarning aria-hidden strokeWidth={2.25} />}
          accent="warning"
          className="h-full"
        >
          <div className="space-y-3">
            <DonutChart
              compact
              size={144}
              caption={t("dashboard.chartComplaints")}
              centerLabel={t("dashboard.complaints")}
              centerValue={String(data.complaints.total)}
              items={complaintSlices}
            />
            {categories.length > 0 ? (
              <HorizontalBars
                caption={t("dashboard.chartCategories")}
                items={categories.slice(0, 4).map((item) => ({
                  key: item.category,
                  label: t(`status.${item.category}`),
                  value: item.count,
                  display: String(item.count),
                }))}
              />
            ) : null}
          </div>
        </ChartCard>

        <ChartCard
          title={t("dashboard.chartMonths")}
          description={t("dashboard.chartCollected")}
          icon={<TrendingUp aria-hidden strokeWidth={2.25} />}
          accent="info"
          className="h-full"
        >
          <div className="space-y-4">
            <AreaChart
              caption={t("dashboard.chartCollected")}
              locale={intl}
              emptyLabel={t("dashboard.chartEmpty")}
              toneIndex={0}
              height={128}
              points={data.trends.map((point) => ({
                key: point.month,
                month: point.month,
                value: asAmount(point.collected),
                display: formatMoney(point.collected),
              }))}
            />
            <DualColumnChart
              caption={t("dashboard.chartMonths")}
              locale={intl}
              emptyLabel={t("dashboard.chartEmpty")}
              primaryLabel={t("dashboard.chartOpened")}
              secondaryLabel={t("dashboard.visitors")}
              height={118}
              points={data.trends.map((point) => ({
                key: point.month,
                month: point.month,
                primary: point.complaints,
                secondary: point.visitors,
              }))}
            />
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
