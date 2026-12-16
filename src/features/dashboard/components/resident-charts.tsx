"use client";

import { CircleDollarSign, ListChecks } from "lucide-react";
import {
  ChartCard,
  DonutChart,
  HorizontalBars,
} from "@/components/ui/charts";
import { useI18n } from "@/i18n/provider";
import { formatMoney } from "../links";
import type { ResidentDashboard } from "../types";

export function ResidentCharts({ data }: { data: ResidentDashboard }) {
  const { t } = useI18n();
  const outstanding = Number(data.maintenance.outstandingBalance);
  const openBills = data.maintenance.openBills.length;
  const paidSum = data.maintenance.recentPayments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0,
  );
  const clearHint = !(outstanding > 0);

  const moneySlices =
    outstanding > 0
      ? [
          {
            key: "outstanding",
            label: t("dashboard.outstanding"),
            value: outstanding,
            display: formatMoney(data.maintenance.outstandingBalance),
          },
          ...(paidSum > 0
            ? [
                {
                  key: "paid",
                  label: t("dashboard.recentPayments"),
                  value: paidSum,
                  display: formatMoney(String(paidSum.toFixed(2))),
                },
              ]
            : []),
        ]
      : [
          {
            key: "clear",
            label: t("dashboard.residentClear"),
            value: 1,
            display: formatMoney("0.00"),
          },
        ];

  const attentionBars = [
    {
      key: "notices",
      label: t("dashboard.unreadNotices"),
      value: data.notices.unreadCount,
      display: String(data.notices.unreadCount),
    },
    {
      key: "complaints",
      label: t("dashboard.openComplaints"),
      value: data.complaints.openOrInProgressCount,
      display: String(data.complaints.openOrInProgressCount),
    },
    {
      key: "visitors",
      label: t("dashboard.pendingVisitors"),
      value: data.visitors.pendingApprovalCount,
      display: String(data.visitors.pendingApprovalCount),
    },
    {
      key: "bills",
      label: t("dashboard.residentOpenBills"),
      value: openBills,
      display: String(openBills),
    },
  ].filter((item) => item.value > 0);

  return (
    <div className="space-y-3">
      <div className="min-w-0">
        <h2 className="type-section text-foreground">
          {t("dashboard.residentChartsTitle")}
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t("dashboard.residentChartsHelp")}
        </p>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <ChartCard
          title={t("dashboard.maintenance")}
          description={
            clearHint
              ? t("dashboard.residentClear")
              : t("dashboard.outstanding")
          }
          icon={<CircleDollarSign aria-hidden strokeWidth={2.25} />}
          accent={clearHint ? "success" : "warning"}
          className="h-full"
        >
          <DonutChart
            compact
            size={148}
            caption={t("dashboard.maintenance")}
            centerLabel={t("dashboard.outstanding")}
            centerValue={
              clearHint
                ? t("dashboard.residentClearShort")
                : formatMoney(data.maintenance.outstandingBalance)
            }
            items={moneySlices}
          />
        </ChartCard>

        <ChartCard
          title={t("dashboard.attention")}
          description={t("dashboard.residentAttentionHelp")}
          icon={<ListChecks aria-hidden strokeWidth={2.25} />}
          accent="info"
          className="h-full"
        >
          {attentionBars.length > 0 ? (
            <HorizontalBars
              caption={t("dashboard.attention")}
              items={attentionBars}
            />
          ) : (
            <p className="px-1 py-6 text-sm text-muted-foreground">
              {t("dashboard.nothingWaiting")}
            </p>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
