"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, DoorOpen, Users } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/layout/status-views";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { dashboardAttentionHref } from "@/features/shell/attention-links";
import { useAttentionQuery } from "@/features/shell/use-attention-counts";
import { useI18n } from "@/i18n/provider";
import { fetchAdminDashboard } from "../api";
import { formatMoney } from "../links";
import { AdminCharts } from "./admin-charts";
import { AdminOpsFeeds } from "./admin-ops-feeds";

type AdminDashboardProps = {
  societyId: string;
};

export function AdminDashboardPanel({ societyId }: AdminDashboardProps) {
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ["dashboard", "admin", societyId],
    staleTime: 30_000,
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

  const occupancyTotal = Math.max(
    1,
    data.occupancy.occupiedUnits + data.occupancy.vacantUnits,
  );
  const occupancyPct = Math.round(
    (data.occupancy.occupiedUnits / occupancyTotal) * 100,
  );

  const updatedLabel =
    query.dataUpdatedAt > 0
      ? t("dashboard.updatedAt", {
          time: new Date(query.dataUpdatedAt).toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          }),
        })
      : null;

  const setupLinks = [
    {
      href: `/societies/${societyId}/buildings`,
      label: t("structure.stepBuildings"),
      icon: Building2,
      meta: String(data.occupancy.totalBuildings),
    },
    {
      href: `/societies/${societyId}/units`,
      label: t("structure.stepUnits"),
      icon: DoorOpen,
      meta: String(data.occupancy.totalUnits),
    },
    {
      href: `/societies/${societyId}/members`,
      label: t("structure.stepMembers"),
      icon: Users,
      meta: String(data.occupancy.activeResidentMemberships),
    },
  ];

  const snapshot = [
    {
      label: t("dashboard.occupied"),
      value: `${occupancyPct}%`,
      hint: `${data.occupancy.occupiedUnits}/${occupancyTotal}`,
    },
    {
      label: t("dashboard.collected"),
      value: formatMoney(data.maintenance.totalCollected),
      hint: t("dashboard.outstanding"),
      hintValue: formatMoney(data.maintenance.totalOutstanding),
    },
    {
      label: t("dashboard.complaints"),
      value: String(data.complaints.open + data.complaints.inProgress),
      hint: t("dashboard.open"),
    },
    {
      label: t("dashboard.visitors"),
      value: String(data.visitors.checkedIn),
      hint:
        data.visitors.pendingApprovals > 0
          ? `${data.visitors.pendingApprovals} ${t("dashboard.pendingApprovals").toLowerCase()}`
          : t("dashboard.checkedIn"),
    },
  ];

  return (
    <div className="page-shell">
      <section className="dashboard-hero gap-4 md:gap-5">
        <div className="flex w-full min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="page-title">{data.society.name}</h1>
              <StatusBadge value={data.society.status} />
            </div>
            {updatedLabel ? (
              <p className="mt-1 text-xs text-muted-foreground">{updatedLabel}</p>
            ) : null}
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              {t("structure.flowHelp")}
            </p>
          </div>
        </div>

        <div className="grid w-full grid-cols-3 gap-2">
          {setupLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-11 min-w-0 flex-col-reverse items-center justify-center gap-0.5 rounded-xl border border-border/70 bg-[color-mix(in_oklch,var(--theme-surface-muted)_55%,transparent)] px-1.5 py-2.5 transition-colors hover:border-border hover:bg-muted/40 sm:flex-row sm:justify-between sm:gap-2 sm:px-3"
              >
                <span className="flex max-w-full min-w-0 items-center gap-2">
                  <Icon
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground max-sm:hidden"
                    strokeWidth={2.25}
                  />
                  <span className="truncate text-xs font-medium text-foreground sm:text-sm">
                    {item.label}
                  </span>
                </span>
                <span className="shrink-0 text-base font-semibold tabular-nums text-foreground sm:text-sm">
                  {item.meta}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="grid w-full grid-cols-2 gap-2 xl:grid-cols-4">
          {snapshot.map((item) => (
            <div
              key={item.label}
              className="min-w-0 rounded-xl border border-border/60 bg-background/60 px-3 py-2.5"
            >
              <p className="type-caption text-muted-foreground">{item.label}</p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-foreground tabular-nums">
                {item.value}
              </p>
              <p className="mt-0.5 text-xs break-words text-muted-foreground sm:truncate">
                {"hintValue" in item && item.hintValue
                  ? `${item.hint}: ${item.hintValue}`
                  : item.hint}
              </p>
            </div>
          ))}
        </div>
      </section>

      <AttentionPanel societyId={societyId} />

      <AdminOpsFeeds societyId={societyId} />

      <AdminCharts data={data} />
    </div>
  );
}

function AttentionPanel({ societyId }: { societyId: string }) {
  const { t } = useI18n();
  const query = useAttentionQuery(societyId);
  const counts = query.data?.counts;
  const items = [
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
      key: "billing" as const,
      count: counts?.billing ?? 0,
      href: dashboardAttentionHref(societyId, "billing", { canManage: true }),
      label: t("dashboard.billingAttention"),
    },
  ].filter((item) => item.count > 0);

  if (query.isLoading) {
    return (
      <section className="space-y-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {t("dashboard.attention")}
        </h2>
        <p className="text-sm font-medium text-foreground" role="status">
          {t("common.loading")}
        </p>
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        {t("dashboard.attention")}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              className="metric-tile flex min-h-11 items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:bg-muted/50"
            >
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="attention-chip">
                {item.count > 99 ? "99+" : item.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
