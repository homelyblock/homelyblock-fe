"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { EntityIdentity } from "@/components/ui/entity-identity";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchSociety } from "@/features/societies/api";
import { useAttentionQuery } from "@/features/shell/use-attention-counts";
import { fetchVisitors } from "@/features/visitors/api";
import type { Visitor } from "@/features/visitors/types";
import { formatDateTime } from "@/lib/format-date";
import { ApiError } from "@/services/api-client";
import { useI18n } from "@/i18n/provider";
import { GUARD_ACTION_LINKS } from "../links";
import { DashboardSection, LinkMetric, RecordLink } from "./metric";
import { QuickActions } from "./quick-actions";

type GuardDashboardProps = {
  societyId: string;
};

async function requireToken() {
  const token = await getBrowserAccessToken();
  if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
  return token;
}

function unitLabel(visitor: Visitor) {
  const unit = visitor.unitNumber ?? visitor.unitId.slice(0, 8);
  return visitor.buildingCode ? `${visitor.buildingCode} · ${unit}` : unit;
}

function VisitorRows({
  societyId,
  visitors,
  emptyTitle,
  emptyHint,
  emphasizeCheckout,
}: {
  societyId: string;
  visitors: Visitor[];
  emptyTitle: string;
  emptyHint: string;
  emphasizeCheckout?: boolean;
}) {
  const { t, intl } = useI18n();
  if (visitors.length === 0) {
    return (
      <EmptyState title={emptyTitle} description={emptyHint} />
    );
  }

  return (
    <ul className="module-list">
      {visitors.map((visitor) => (
        <li key={visitor.id}>
          <RecordLink href={`/societies/${societyId}/visitors/${visitor.id}`}>
            <EntityIdentity
              title={visitor.visitorName}
              subtitle={
                <span>
                  {unitLabel(visitor)} · {visitor.purpose}
                </span>
              }
              meta={
                <>
                  <StatusBadge value={visitor.status} />
                  {emphasizeCheckout && visitor.status === "CHECKED_IN" ? (
                    <span className="attention-chip text-[11px]">
                      {t("dashboard.checkOutAction")}
                    </span>
                  ) : null}
                  {visitor.status === "APPROVED" ? (
                    <span className="attention-chip text-[11px]">
                      {t("dashboard.awaitingArrivalChip")}
                    </span>
                  ) : null}
                </>
              }
              showAvatar
            />
            <p className="mt-1 text-xs text-muted-foreground sm:ml-14">
              {t("detail.expected")}: {formatDateTime(visitor.expectedAt, intl)}
            </p>
          </RecordLink>
        </li>
      ))}
    </ul>
  );
}

export function GuardDashboardPanel({ societyId }: GuardDashboardProps) {
  const { t } = useI18n();
  const attention = useAttentionQuery(societyId);

  const societyQuery = useQuery({
    queryKey: ["society", societyId, "guard-dashboard"],
    queryFn: async () => fetchSociety(await requireToken(), societyId),
  });

  const awaitingQuery = useQuery({
    queryKey: ["visitors", societyId, "APPROVED", 1, "guard-dashboard"],
    queryFn: async () =>
      fetchVisitors(await requireToken(), societyId, {
        status: "APPROVED",
        page: 1,
        limit: 8,
      }),
  });

  const insideQuery = useQuery({
    queryKey: ["visitors", societyId, "CHECKED_IN", 1, "guard-dashboard"],
    queryFn: async () =>
      fetchVisitors(await requireToken(), societyId, {
        status: "CHECKED_IN",
        page: 1,
        limit: 8,
      }),
  });

  const recentQuery = useQuery({
    queryKey: ["visitors", societyId, "all", 1, "guard-dashboard"],
    queryFn: async () =>
      fetchVisitors(await requireToken(), societyId, {
        page: 1,
        limit: 8,
      }),
  });

  const loading =
    societyQuery.isLoading ||
    awaitingQuery.isLoading ||
    insideQuery.isLoading ||
    recentQuery.isLoading;

  if (loading) {
    return <LoadingSkeleton label={t("dashboard.loadingGuard")} />;
  }

  const firstError =
    societyQuery.error ??
    awaitingQuery.error ??
    insideQuery.error ??
    recentQuery.error;

  if (firstError) {
    return (
      <div className="page-shell">
        <QueryError
          message={
            firstError instanceof ApiError
              ? firstError.message
              : t("dashboard.loadError")
          }
          onRetry={() => {
            void societyQuery.refetch();
            void awaitingQuery.refetch();
            void insideQuery.refetch();
            void recentQuery.refetch();
            void attention.refetch();
          }}
          retryLabel={t("common.retry")}
        />
      </div>
    );
  }

  const society = societyQuery.data;
  if (!society) return null;

  const awaiting = awaitingQuery.data?.items ?? [];
  const inside = insideQuery.data?.items ?? [];
  const recent = recentQuery.data?.items ?? [];
  const awaitingTotal = awaitingQuery.data?.total ?? awaiting.length;
  const insideTotal = insideQuery.data?.total ?? inside.length;
  const gateReady = attention.data?.counts.visitors ?? awaitingTotal + insideTotal;

  const updatedAt = Math.max(
    societyQuery.dataUpdatedAt,
    awaitingQuery.dataUpdatedAt,
    insideQuery.dataUpdatedAt,
    recentQuery.dataUpdatedAt,
  );
  const updatedLabel =
    updatedAt > 0
      ? t("dashboard.updatedAt", {
          time: new Date(updatedAt).toLocaleTimeString(undefined, {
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
            {t("dashboard.guardSubtitle")}
          </p>
          <h1 className="page-title mt-1">{society.name}</h1>
          {updatedLabel ? (
            <p className="mt-1 text-xs text-muted-foreground">{updatedLabel}</p>
          ) : null}
        </div>
        <StatusBadge value={society.status} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <LinkMetric
          href={`/societies/${societyId}/visitors?status=APPROVED`}
          label={t("dashboard.awaitingArrival")}
          value={awaitingTotal}
          emphasize={awaitingTotal > 0}
        />
        <LinkMetric
          href={`/societies/${societyId}/visitors?status=CHECKED_IN`}
          label={t("dashboard.currentlyInside")}
          value={insideTotal}
          emphasize={insideTotal > 0}
        />
        <LinkMetric
          href={`/societies/${societyId}/visitors`}
          label={t("dashboard.gateReady")}
          value={gateReady}
        />
      </div>

      <QuickActions
        societyId={societyId}
        actions={[
          "register_walk_in",
          "view_approved",
          "view_checked_in",
          "view_visitors",
        ]}
        catalog={GUARD_ACTION_LINKS}
      />

      <DashboardSection
        title={t("dashboard.awaitingArrival")}
        action={{
          href: `/societies/${societyId}/visitors?status=APPROVED`,
          label: t("dashboard.viewVisitors"),
        }}
      >
        <VisitorRows
          societyId={societyId}
          visitors={awaiting}
          emptyTitle={t("dashboard.noAwaitingArrival")}
          emptyHint={t("dashboard.noAwaitingArrivalHint")}
        />
      </DashboardSection>

      <DashboardSection
        title={t("dashboard.currentlyInside")}
        action={{
          href: `/societies/${societyId}/visitors?status=CHECKED_IN`,
          label: t("dashboard.viewVisitors"),
        }}
      >
        <VisitorRows
          societyId={societyId}
          visitors={inside}
          emptyTitle={t("dashboard.noCheckedIn")}
          emptyHint={t("dashboard.noCheckedInHint")}
          emphasizeCheckout
        />
      </DashboardSection>

      <DashboardSection
        title={t("dashboard.recentVisitorActivity")}
        action={{
          href: `/societies/${societyId}/visitors`,
          label: t("dashboard.viewVisitors"),
        }}
      >
        {recent.length === 0 ? (
          <EmptyState
            title={t("dashboard.noVisitors")}
            description={t("work.noVisitorsGuardHint")}
            action={
              <Link
                href={`/societies/${societyId}/visitors/walk-in`}
                className="text-sm font-medium text-primary hover:underline"
              >
                {t("work.registerWalkIn")}
              </Link>
            }
          />
        ) : (
          <VisitorRows
            societyId={societyId}
            visitors={recent}
            emptyTitle={t("dashboard.noVisitors")}
            emptyHint={t("work.noVisitorsGuardHint")}
          />
        )}
      </DashboardSection>

      {attention.isError ? (
        <Alert>
          <p className="text-sm text-muted-foreground">
            {t("dashboard.attentionLoadSoft")}
          </p>
        </Alert>
      ) : null}
    </div>
  );
}
