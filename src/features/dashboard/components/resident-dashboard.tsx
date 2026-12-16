"use client";

import { useQuery } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { LoadingSkeleton } from "@/components/layout/status-views";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchServices } from "@/features/services/api";
import { formatDate } from "@/lib/format-date";
import { formatIndianPhone } from "@/lib/indian-phone";
import { ApiError } from "@/services/api-client";
import { dashboardAttentionHref } from "@/features/shell/attention-links";
import { useI18n } from "@/i18n/provider";
import { fetchResidentDashboard } from "../api";
import { formatMoney, RESIDENT_ACTION_LINKS } from "../links";
import { ActivityList } from "./activity-list";
import { DashboardSection, LinkMetric, RecordLink } from "./metric";
import { MobileCollapsible } from "./mobile-collapsible";
import { QuickActions } from "./quick-actions";
import { ResidentCharts } from "./resident-charts";

type ResidentDashboardProps = {
  societyId: string;
};

async function requireToken() {
  const token = await getBrowserAccessToken();
  if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
  return token;
}

export function ResidentDashboardPanel({ societyId }: ResidentDashboardProps) {
  const { t, intl } = useI18n();
  const query = useQuery({
    queryKey: ["dashboard", "resident", societyId],
    queryFn: async () => fetchResidentDashboard(await requireToken(), societyId),
  });
  const servicesQuery = useQuery({
    queryKey: ["services", societyId, "dashboard"],
    queryFn: async () =>
      fetchServices(await requireToken(), societyId, { active: true, limit: 4 }),
  });

  if (query.isLoading) {
    return <LoadingSkeleton label={t("dashboard.loadingResident")} />;
  }

  if (query.isError) {
    return (
      <Alert>
        <p>
          {query.error instanceof ApiError
            ? query.error.message
            : t("dashboard.loadError")}
        </p>
        <button type="button" className="mt-2 font-medium underline" onClick={() => void query.refetch()}>
          {t("common.retry")}
        </button>
      </Alert>
    );
  }

  const data = query.data;
  if (!data) return null;
  const unitLabel =
    data.membership.buildingName && data.membership.unitNumber
      ? `${data.membership.buildingName} · ${t("dashboard.unitWord")} ${data.membership.unitNumber}`
      : t("dashboard.noPrimaryUnit");
  const outstanding = Number(data.maintenance.outstandingBalance);
  const attentionItems = [
    {
      key: "billing",
      href: dashboardAttentionHref(societyId, "billing", { canManage: false }),
      label: t("dashboard.outstanding"),
      value: formatMoney(data.maintenance.outstandingBalance),
      show: outstanding > 0,
    },
    {
      key: "notices",
      href: dashboardAttentionHref(societyId, "notices", { canManage: false }),
      label: t("dashboard.unreadNotices"),
      value: data.notices.unreadCount,
      show: data.notices.unreadCount > 0,
    },
    {
      key: "complaints",
      href: dashboardAttentionHref(societyId, "complaints", {
        canManage: false,
      }),
      label: t("dashboard.openComplaints"),
      value: data.complaints.openOrInProgressCount,
      show: data.complaints.openOrInProgressCount > 0,
    },
    {
      key: "visitors",
      href: dashboardAttentionHref(societyId, "visitors", { canManage: false }),
      label: t("dashboard.pendingVisitors"),
      value: data.visitors.pendingApprovalCount,
      show: data.visitors.pendingApprovalCount > 0,
    },
  ].filter((item) => item.show);
  const updatedLabel =
    query.dataUpdatedAt > 0
      ? t("dashboard.updatedAt", {
          time: new Date(query.dataUpdatedAt).toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          }),
        })
      : null;

  return (
    <div className="page-shell">
      <div className="dashboard-hero">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {unitLabel}
          </p>
          <h1 className="page-title mt-1">{data.society.name}</h1>
          {updatedLabel ? (
            <p className="mt-1 text-xs text-muted-foreground">{updatedLabel}</p>
          ) : null}
        </div>
        <StatusBadge value={data.membership.status} />
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {t("dashboard.attention")}
        </h2>
        {attentionItems.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {attentionItems.map((item) => (
              <LinkMetric
                key={item.key}
                href={item.href}
                label={item.label}
                value={item.value}
                emphasize
              />
            ))}
          </div>
        ) : (
          <p className="surface-card px-4 py-3 text-sm text-muted-foreground">
            {t("dashboard.nothingWaiting")}
          </p>
        )}
      </section>

      <div className="module-stack">
      <QuickActions
        societyId={societyId}
        actions={data.quickActions}
        catalog={RESIDENT_ACTION_LINKS}
      />

      <ResidentCharts data={data} />

      <DashboardSection
        title={t("dashboard.maintenance")}
        action={{ href: `/societies/${societyId}/billing`, label: t("dashboard.viewBills") }}
      >
        {data.maintenance.openBills.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("dashboard.noOpenBills")}</p>
        ) : (
          <ul className="module-list">
            {data.maintenance.openBills.map((bill) => (
              <li key={bill.id}>
                <RecordLink href={`/societies/${societyId}/billing/bills/${bill.id}`}>
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {bill.invoiceNumber} · {formatMoney(bill.outstandingAmount)} {t("dashboard.due")} {formatDate(bill.dueDate, intl)}
                    </span>
                    <StatusBadge value={bill.status} />
                  </span>
                </RecordLink>
              </li>
            ))}
          </ul>
        )}
        {data.maintenance.recentPayments.length > 0 ? (
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {t("dashboard.recentPayments")}
            </p>
            <ul className="module-list text-sm text-foreground">
              {data.maintenance.recentPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="list-row px-3 py-2.5 text-foreground sm:px-3.5"
                >
                  {formatMoney(payment.amount)} · {payment.method.replaceAll("_", " ")} ·{" "}
                  {formatDate(payment.paidAt, intl)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </DashboardSection>

      <MobileCollapsible summary={t("dashboard.moreAtHome")}>
        <DashboardSection
          title={t("dashboard.notices")}
          action={{ href: `/societies/${societyId}/notices`, label: t("dashboard.allNotices") }}
        >
          {data.notices.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.noNotices")}</p>
          ) : (
            <ul className="module-list">
              {data.notices.recent.map((notice) => (
                <li key={notice.id}>
                  <RecordLink href={`/societies/${societyId}/notices/${notice.id}`}>
                    {notice.title}
                    {!notice.isRead ? ` · ${t("dashboard.unreadMark")}` : ""}
                  </RecordLink>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection
          title={t("dashboard.complaints")}
          action={{ href: `/societies/${societyId}/complaints`, label: t("dashboard.allComplaints") }}
        >
          {data.complaints.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.noComplaints")}</p>
          ) : (
            <ul className="module-list">
              {data.complaints.recent.map((complaint) => (
                <li key={complaint.id}>
                  <RecordLink href={`/societies/${societyId}/complaints/${complaint.id}`}>
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span>{complaint.title}</span>
                      <StatusBadge value={complaint.status} />
                    </span>
                  </RecordLink>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection
          title={t("dashboard.visitors")}
          action={{ href: `/societies/${societyId}/visitors`, label: t("dashboard.visitorRecords") }}
        >
          {data.visitors.recentExpected.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.noVisitors")}</p>
          ) : (
            <ul className="module-list">
              {data.visitors.recentExpected.map((visitor) => (
                <li key={visitor.id}>
                  <RecordLink href={`/societies/${societyId}/visitors/${visitor.id}`}>
                    <EntityIdentity
                      title={visitor.visitorName}
                      trailing={<StatusBadge value={visitor.status} />}
                    />
                  </RecordLink>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection
          title={t("dashboard.services")}
          action={{ href: `/societies/${societyId}/services`, label: t("dashboard.fullDirectory") }}
        >
          {servicesQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.loadingServices")}</p>
          ) : servicesQuery.isError || !servicesQuery.data ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.servicesFailed")}</p>
          ) : servicesQuery.data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dashboard.noServices")}</p>
          ) : (
            <ul className="module-list">
              {servicesQuery.data.items.map((service) => (
                <li key={service.id}>
                  <RecordLink href={`/societies/${societyId}/services/${service.id}`}>
                    <span className="font-medium">{service.name}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {service.category.replaceAll("_", " ").toLowerCase()} · {formatIndianPhone(service.phone)}
                    </span>
                  </RecordLink>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection title={t("dashboard.recentActivity")}>
          <ActivityList
            societyId={societyId}
            items={data.recentActivity}
            emptyMessage={t("dashboard.noActivity")}
          />
        </DashboardSection>
      </MobileCollapsible>
      </div>
    </div>
  );
}
