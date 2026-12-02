"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import {
  filterControlClassName,
  primaryActionClassName,
} from "@/components/ui/control";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { ListPager } from "@/components/ui/list-pager";
import { formatStatus } from "@/components/ui/status-tone";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchVisitors } from "../api";
import type { VisitorStatus } from "../types";

const PAGE_SIZE = 20;
const STATUSES: VisitorStatus[] = [
  "PENDING",
  "APPROVED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
];

type VisitorsListProps = {
  societyId: string;
  canManage: boolean;
  /** Gate walk-in / society-wide ops. Defaults to canManage. */
  canGate?: boolean;
};

export function VisitorsList(props: VisitorsListProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("work.loading")} variant="list" />}
    >
      <VisitorsListInner {...props} />
    </Suspense>
  );
}

function VisitorsListInner({
  societyId,
  canManage,
  canGate = canManage,
}: VisitorsListProps) {
  const { t, intl } = useI18n();
  const { status, setStatus } = useListStatusParam(STATUSES);
  const [page, setPage] = useState(1);
  const gateOps = canGate || canManage;

  useEffect(() => {
    setPage(1);
  }, [status]);

  const query = useQuery({
    queryKey: ["visitors", societyId, status || "all", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchVisitors(token, societyId, {
        status: status || undefined,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const visitors = query.data?.items ?? [];
  const pendingTotal = status === "PENDING" ? (query.data?.total ?? 0) : 0;
  const guardOnly = canGate && !canManage;
  const registerHref = gateOps
    ? `/societies/${societyId}/visitors/walk-in`
    : `/societies/${societyId}/visitors/expected`;
  const registerLabel = gateOps
    ? t("work.registerWalkIn")
    : t("work.registerVisitor");
  const listDescription = guardOnly
    ? t("work.visitorsGuard")
    : gateOps
      ? t("work.visitorsAdmin")
      : t("work.visitorsResident");
  const emptyHint = status
    ? t("work.noVisitorsFilterHint")
    : guardOnly
      ? t("work.noVisitorsGuardHint")
      : gateOps
        ? t("work.noVisitorsAdminHint")
        : t("work.noVisitorsResidentHint");

  return (
    <div className="module-stack">
      <PageHeader
        title={t("work.visitorsTitle")}
        description={listDescription}
        actions={
          <Link href={registerHref} className={primaryActionClassName}>
            {registerLabel}
          </Link>
        }
      />
      {pendingTotal > 0 && !guardOnly ? (
        <p className="text-sm font-medium text-warning">
          {t("work.awaitingApproval", { count: pendingTotal })}
        </p>
      ) : null}
      {pendingTotal > 0 && guardOnly ? (
        <p className="text-sm font-medium text-muted-foreground">
          {t("work.awaitingResidentApproval", { count: pendingTotal })}
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[10rem] flex-1 space-y-1.5 sm:max-w-xs sm:flex-none">
          <label
            htmlFor="visitor-status-filter"
            className="block text-sm font-medium text-foreground"
          >
            {t("work.statusLabel")}
          </label>
          <select
            id="visitor-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as VisitorStatus | "");
            }}
            className={`${filterControlClassName} w-full`}
          >
            <option value="">{t("work.all")}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {query.isLoading ? (
        <LoadingSkeleton label={t("work.loading")} variant="list" />
      ) : null}
      {query.isError ? (
        <QueryError
          message={
            query.error instanceof ApiError
              ? query.error.message
              : t("work.loadFailed")
          }
          onRetry={() => void query.refetch()}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {!query.isLoading && !query.isError && visitors.length === 0 ? (
        <EmptyState
          title={status ? t("work.noVisitorsFilter") : t("work.noVisitorsEmpty")}
          description={emptyHint}
          action={
            <Link href={registerHref} className={primaryActionClassName}>
              {registerLabel}
            </Link>
          }
        />
      ) : null}

      {visitors.length > 0 ? (
        <ul className="module-list">
          {visitors.map((visitor) => (
            <li key={visitor.id}>
              <Link
                href={`/societies/${societyId}/visitors/${visitor.id}`}
                className="list-row block px-3 py-2.5 transition-colors hover:bg-muted/50 sm:px-3.5"
              >
                <EntityIdentity
                  title={visitor.visitorName}
                  subtitle={
                    <span className="capitalize">
                      {formatStatus(visitor.entryType)} · {t("work.unit")}{" "}
                      {visitor.unitNumber ?? visitor.unitId.slice(0, 8)} ·{" "}
                      {visitor.purpose}
                    </span>
                  }
                  meta={
                    <>
                      <StatusBadge value={visitor.status} />
                      {visitor.status === "PENDING" ? (
                        <span className="attention-chip text-[11px]">
                          {guardOnly
                            ? t("work.awaitingResidentChip")
                            : t("work.needsApproval")}
                        </span>
                      ) : null}
                      {visitor.status === "APPROVED" && gateOps ? (
                        <span className="attention-chip text-[11px]">
                          {t("dashboard.awaitingArrivalChip")}
                        </span>
                      ) : null}
                      {visitor.status === "CHECKED_IN" && gateOps ? (
                        <span className="attention-chip text-[11px]">
                          {t("dashboard.checkOutAction")}
                        </span>
                      ) : null}
                    </>
                  }
                  showAvatar
                />
                <p className="mt-2 text-xs text-muted-foreground sm:ml-14">
                  {t("detail.expected")}: {formatDateTime(visitor.expectedAt, intl)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <ListPager
        page={query.data?.page ?? page}
        pageSize={query.data?.limit ?? PAGE_SIZE}
        total={query.data?.total ?? 0}
        disabled={query.isFetching}
        onPage={setPage}
      />
    </div>
  );
}
