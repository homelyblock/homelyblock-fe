"use client";

import { MeterList, MonthColumns } from "@/components/ui/meter-chart";
import { useI18n } from "@/i18n/provider";
import { formatMoney } from "../links";
import type { AdminDashboard } from "../types";
import { DashboardSection } from "./metric";

function asAmount(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function AdminCharts({ data }: { data: AdminDashboard }) {
  const { t, intl } = useI18n();
  const homes = [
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
  ];
  const money = [
    {
      key: "billed",
      label: t("dashboard.billed"),
      value: asAmount(data.maintenance.totalBilled),
      display: formatMoney(data.maintenance.totalBilled),
    },
    {
      key: "collected",
      label: t("dashboard.collected"),
      value: asAmount(data.maintenance.totalCollected),
      display: formatMoney(data.maintenance.totalCollected),
    },
    {
      key: "outstanding",
      label: t("dashboard.outstanding"),
      value: asAmount(data.maintenance.totalOutstanding),
      display: formatMoney(data.maintenance.totalOutstanding),
    },
  ];
  const closed = Math.max(
    0,
    data.complaints.total -
      data.complaints.open -
      data.complaints.inProgress -
      data.complaints.resolved,
  );
  const complaints = [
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

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <DashboardSection className="chart-card" title={t("dashboard.chartHomes")}>
        <MeterList caption={t("dashboard.chartHomes")} items={homes} />
      </DashboardSection>
      <DashboardSection className="chart-card" title={t("dashboard.chartMoney")}>
        <MeterList caption={t("dashboard.chartMoney")} items={money} />
      </DashboardSection>
      <DashboardSection className="chart-card" title={t("dashboard.chartComplaints")}>
        <MeterList caption={t("dashboard.chartComplaints")} items={complaints} />
        {categories.length > 0 ? (
          <MeterList
            caption={t("dashboard.chartCategories")}
            items={categories.map((item) => ({
              key: item.category,
              label: t(`status.${item.category}`),
              value: item.count,
              display: String(item.count),
            }))}
          />
        ) : null}
      </DashboardSection>
      <DashboardSection className="chart-card" title={t("dashboard.chartMonths")}>
        <div className="grid min-w-0 gap-4">
          <MonthColumns
            caption={t("dashboard.chartCollected")}
            seriesLabel={t("dashboard.chartCollected")}
            emptyLabel={t("dashboard.chartEmpty")}
            locale={intl}
            points={data.trends.map((point) => ({
              month: point.month,
              value: asAmount(point.collected),
              display: formatMoney(point.collected),
            }))}
          />
          <MonthColumns
            caption={t("dashboard.chartOpened")}
            seriesLabel={t("dashboard.chartOpened")}
            emptyLabel={t("dashboard.chartEmpty")}
            tone="accent"
            locale={intl}
            points={data.trends.map((point) => ({
              month: point.month,
              value: point.complaints,
            }))}
          />
        </div>
      </DashboardSection>
    </div>
  );
}
