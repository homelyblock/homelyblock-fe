"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { LoadingSkeleton } from "@/components/layout/status-views";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { dashboardAttentionHref } from "@/features/shell/attention-links";
import { useAttentionQuery } from "@/features/shell/use-attention-counts";
import { useI18n } from "@/i18n/provider";
import { fetchAdminDashboard } from "../api";
import { ADMIN_ACTION_LINKS, formatMoney } from "../links";
import { ActivityList } from "./activity-list";
import { AdminCharts } from "./admin-charts";
import { DashboardSection, Metric, RecordLink } from "./metric";
import { MobileCollapsible } from "./mobile-collapsible";
import { QuickActions } from "./quick-actions";

type AdminDashboardProps = {
  societyId: string;
};

export function AdminDashboardPanel({ societyId }: AdminDashboardProps) {
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ["dashboard", "admin", societyId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchAdminDashboard(token, societyId);
    },
  });

  if (query.isLoading) {
    return (
      <div className="page-shell">
        <AttentionPanel societyId={societyId} />
        <LoadingSkeleton label={t("dashboard.loadingAdmin")} variant="list" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="page-shell">
        <AttentionPanel societyId={societyId} />
        <Alert>
          <p>
            {query.error instanceof ApiError
              ? query.error.message
              : t("dashboard.loadError")}
          </p>
          <button
            type="button"
            className="mt-2 min-h-11 font-medium underline md:min-h-0"
            onClick={() => void query.refetch()}
          >
            {t("common.retry")}
          </button>
        </Alert>
      </div>
    );
  }

  const data = query.data;
  if (!data) return null;
  const period =
    data.maintenance.periodYear && data.maintenance.periodMonth
      ? `${data.maintenance.periodYear}-${String(data.maintenance.periodMonth).padStart(2, "0")}`
      : t("dashboard.noPeriod");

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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t("dashboard.adminSubtitle", { period })}
          </p>
          <h1 className="page-title mt-1">{data.society.name}</h1>
          {updatedLabel ? (
            <p className="mt-1 text-xs text-muted-foreground">{updatedLabel}</p>
          ) : null}
        </div>
        <StatusBadge value={data.society.status} />
      </div>

      <AttentionPanel societyId={societyId} />

      <AdminCharts data={data} />

      <QuickActions
        societyId={societyId}
        actions={data.quickActions}
        catalog={ADMIN_ACTION_LINKS}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <DashboardSection
          title={t("dashboard.complaints")}
          action={{ href: `/societies/${societyId}/complaints`, label: t("dashboard.viewComplaints") }}
        >
          <p className="text-xs text-muted-foreground">
            {t("dashboard.open")} {data.complaints.open}
            {" · "}
            {t("dashboard.inProgress")} {data.complaints.inProgress}
            {" · "}
            {t("dashboard.highOrUrgent")} {data.complaints.highOrUrgent}
          </p>
          {data.complaints.recent.length > 0 ? (
            <ul className="module-list">
              {data.complaints.recent.slice(0, 5).map((complaint) => (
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
          ) : (
            <p className="text-sm text-muted-foreground">{t("dashboard.noComplaints")}</p>
          )}
        </DashboardSection>

        <DashboardSection
          title={t("dashboard.visitors")}
          action={{ href: `/societies/${societyId}/visitors`, label: t("dashboard.viewVisitors") }}
        >
          <p className="text-xs text-muted-foreground">
            {t("dashboard.pendingApprovals")} {data.visitors.pendingApprovals}
            {" · "}
            {t("dashboard.checkedIn")} {data.visitors.checkedIn}
          </p>
          {data.visitors.recent.length > 0 ? (
            <ul className="module-list">
              {data.visitors.recent.slice(0, 5).map((visitor) => (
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
          ) : (
            <p className="text-sm text-muted-foreground">{t("dashboard.noVisitors")}</p>
          )}
        </DashboardSection>
      </div>

      <MobileCollapsible summary={t("dashboard.moreSocietyDetails")}>
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <DashboardSection title={t("dashboard.communitySnapshot")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric label={t("dashboard.buildings")} value={data.occupancy.totalBuildings} />
              <Metric label={t("dashboard.units")} value={data.occupancy.totalUnits} />
              <Metric label={t("dashboard.occupied")} value={data.occupancy.occupiedUnits} />
              <Metric label={t("dashboard.vacant")} value={data.occupancy.vacantUnits} />
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              {t("dashboard.residents")}: {data.occupancy.activeResidentMemberships}
              {" · "}
              {t("dashboard.administrators")}: {data.occupancy.activeAdminMemberships}
              {" · "}
              {t("dashboard.householdMembers")}: {data.occupancy.activeHouseholdMembers}
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              {t("dashboard.occupancyDefinition")}
            </p>
          </DashboardSection>

          <DashboardSection
            title={t("dashboard.financeSnapshot")}
            action={{ href: `/societies/${societyId}/billing`, label: t("dashboard.openBilling") }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric label={t("dashboard.outstanding")} value={formatMoney(data.maintenance.totalOutstanding)} />
              <Metric label={t("dashboard.overdue")} value={formatMoney(data.maintenance.overdueAmount)} />
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              {t("dashboard.billed")}: {formatMoney(data.maintenance.totalBilled)}
              {" · "}
              {t("dashboard.collected")}: {formatMoney(data.maintenance.totalCollected)}
              {" · "}
              {t("dashboard.unpaidBills")}: {data.maintenance.unpaidInvoiceCount}
            </p>
            <p className="text-xs text-muted-foreground">{t("dashboard.amountsNote")}</p>
          </DashboardSection>
        </div>

        <DashboardSection
          title={t("dashboard.notices")}
          action={{ href: `/societies/${societyId}/notices/new`, label: t("dashboard.createNotice") }}
        >
          <p className="text-xs text-muted-foreground">
            {t("dashboard.drafts")} {data.notices.draftCount}
            {" · "}
            {t("dashboard.published")} {data.notices.publishedCount}
          </p>
          {data.notices.recent.length > 0 ? (
            <ul className="module-list">
              {data.notices.recent.map((notice) => (
                <li key={notice.id}>
                  <RecordLink href={`/societies/${societyId}/notices/${notice.id}`}>
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span>{notice.title}</span>
                      <StatusBadge value={notice.status} />
                    </span>
                  </RecordLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t("dashboard.noNotices")}</p>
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
  );
}

function AttentionPanel({ societyId }: { societyId: string }) {
  const { t } = useI18n();
  const query = useAttentionQuery(societyId);
  const counts = query.data?.counts;
  const items = [
    {
      key: "complaints" as const,
      count: counts?.complaints ?? 0,
      href: dashboardAttentionHref(societyId, "complaints", { canManage: true }),
      label: t("nav.complaints"),
    },
    {
      key: "members" as const,
      count: counts?.members ?? 0,
      href: dashboardAttentionHref(societyId, "members", { canManage: true }),
      label: t("dashboard.pendingMembers"),
    },
    {
      key: "visitors" as const,
      count: counts?.visitors ?? 0,
      href: dashboardAttentionHref(societyId, "visitors", { canManage: true }),
      label: t("dashboard.pendingApprovals"),
    },
    {
      key: "notices" as const,
      count: counts?.notices ?? 0,
      href: dashboardAttentionHref(societyId, "notices", { canManage: true }),
      label: t("nav.notices"),
    },
    {
      key: "billing" as const,
      count: counts?.billing ?? 0,
      href: dashboardAttentionHref(societyId, "billing", { canManage: true }),
      label: t("dashboard.billingAttention"),
    },
  ].filter((item) => item.count > 0);

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        {t("dashboard.attention")}
      </h2>
      {query.isLoading ? (
        <p className="text-sm font-medium text-foreground" role="status">
          {t("common.loading")}
        </p>
      ) : items.length === 0 ? (
        <p className="surface-card px-4 py-3 text-sm text-muted-foreground">
          {t("dashboard.nothingWaiting")}
        </p>
      ) : (
        <ul className="module-list sm:grid sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                className="metric-tile flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
              >
                <span className="font-medium text-foreground">{item.label}</span>
                <span className="attention-chip">
                  {item.count > 99 ? "99+" : item.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
