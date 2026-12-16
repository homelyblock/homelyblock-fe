"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/layout/status-views";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { dashboardAttentionHref } from "@/features/shell/attention-links";
import { useAttentionQuery } from "@/features/shell/use-attention-counts";
import { useI18n } from "@/i18n/provider";
import { fetchAdminDashboard } from "../api";
import { AdminCharts } from "./admin-charts";
import { AdminOpsFeeds } from "./admin-ops-feeds";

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
        <div className="min-w-0">
          <h1 className="page-title">{data.society.name}</h1>
          {updatedLabel ? (
            <p className="mt-1 text-xs text-muted-foreground">{updatedLabel}</p>
          ) : null}
        </div>
        <StatusBadge value={data.society.status} />
      </div>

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
      <section className="space-y-3">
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
    <section className="space-y-3">
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        {t("dashboard.attention")}
      </h2>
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
    </section>
  );
}
