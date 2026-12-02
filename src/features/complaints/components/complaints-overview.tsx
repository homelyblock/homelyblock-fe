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
import { ListPager } from "@/components/ui/list-pager";
import { formatStatus } from "@/components/ui/status-tone";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchComplaintDashboard, fetchComplaints } from "../api";
import type {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from "../types";

const PAGE_SIZE = 20;
const COMPLAINT_STATUSES: ComplaintStatus[] = [
  "OPEN",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "REOPENED",
];

type ComplaintsOverviewProps = {
  societyId: string;
  canManage: boolean;
};

export function ComplaintsOverview(props: ComplaintsOverviewProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("work.loading")} variant="list" />}
    >
      <ComplaintsOverviewInner {...props} />
    </Suspense>
  );
}

function ComplaintsOverviewInner({
  societyId,
  canManage,
}: ComplaintsOverviewProps) {
  const { t, intl } = useI18n();
  const { status, setStatus } = useListStatusParam(COMPLAINT_STATUSES);
  const [category, setCategory] = useState<ComplaintCategory | "">("");
  const [priority, setPriority] = useState<ComplaintPriority | "">("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const dashboardQuery = useQuery({
    queryKey: ["complaints-dashboard", societyId],
    enabled: canManage,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchComplaintDashboard(token, societyId);
    },
  });

  const listQuery = useQuery({
    queryKey: [
      "complaints",
      societyId,
      status || "all",
      category || "all",
      priority || "all",
      page,
    ],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchComplaints(token, societyId, {
        status: status || undefined,
        category: category || undefined,
        priority: priority || undefined,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  return (
    <div className="module-stack">
      <PageHeader
        title={
          canManage ? t("work.complaintsTitle") : t("work.complaintsMine")
        }
        description={
          canManage
            ? t("work.complaintsAdminHelp")
            : t("work.complaintsResidentHelp")
        }
        actions={
          !canManage ? (
            <Link
              href={`/societies/${societyId}/complaints/new`}
              className={primaryActionClassName}
            >
              {t("complaints.title")}
            </Link>
          ) : undefined
        }
      />

      {canManage ? (
        <section className="space-y-3" aria-label="Complaint dashboard">
          {dashboardQuery.isLoading ? (
            <LoadingSkeleton label={t("work.loading")} variant="list" />
          ) : null}
          {dashboardQuery.isError ? (
            <QueryError
              message={
                dashboardQuery.error instanceof ApiError
                  ? dashboardQuery.error.message
                  : t("work.loadFailed")
              }
              onRetry={() => void dashboardQuery.refetch()}
              retryLabel={t("common.retry")}
            />
          ) : null}
          {dashboardQuery.data ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Total", dashboardQuery.data.total],
                ["Open", dashboardQuery.data.open],
                ["In progress", dashboardQuery.data.inProgress],
                ["Resolved", dashboardQuery.data.resolved],
                ["High / urgent", dashboardQuery.data.highOrUrgent],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="metric-tile"
                >
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                    {value}
                  </p>
                </div>
              ))}
              <div className="metric-tile sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  By category
                </p>
                <p className="mt-1 text-sm text-foreground">
                  {dashboardQuery.data.byCategory.length === 0
                    ? "No complaints yet."
                    : dashboardQuery.data.byCategory
                        .map((row) => `${formatStatus(row.category)} ${row.count}`)
                        .join(" · ")}
                </p>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Status filter"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ComplaintStatus | "");
          }}
          className={filterControlClassName}
        >
          <option value="">{t("work.allStatuses")}</option>
          {COMPLAINT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
        <select
          aria-label="Category filter"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value as ComplaintCategory | "");
            setPage(1);
          }}
          className={filterControlClassName}
        >
          <option value="">{t("work.allCategories")}</option>
          {(
            [
              "PLUMBING",
              "ELECTRICAL",
              "CLEANING",
              "LIFT",
              "SECURITY",
              "PARKING",
              "GENERAL",
              "OTHER",
            ] as ComplaintCategory[]
          ).map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
        <select
          aria-label="Priority filter"
          value={priority}
          onChange={(event) => {
            setPriority(event.target.value as ComplaintPriority | "");
            setPage(1);
          }}
          className={filterControlClassName}
        >
          <option value="">{t("work.allPriorities")}</option>
          {(["LOW", "MEDIUM", "HIGH", "URGENT"] as ComplaintPriority[]).map(
            (value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ),
          )}
        </select>
      </div>

      <section className="space-y-3" aria-label="Complaint list">
        {listQuery.isLoading ? (
          <LoadingSkeleton label={t("work.loading")} variant="list" />
        ) : null}
        {listQuery.isError ? (
          <QueryError
            message={
              listQuery.error instanceof ApiError
                ? listQuery.error.message
                : t("work.loadFailed")
            }
            onRetry={() => void listQuery.refetch()}
            retryLabel={t("common.retry")}
          />
        ) : null}
        {!listQuery.isLoading &&
        !listQuery.isError &&
        (listQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            title={
              status || category || priority
                ? t("work.noComplaintsFiltered")
                : t("dashboard.noComplaints")
            }
            description={
              status || category || priority
                ? t("work.noComplaintsFilteredHint")
                : canManage
                  ? undefined
                  : t("work.noComplaintsResidentHint")
            }
            action={
              !canManage ? (
                <Link
                  href={`/societies/${societyId}/complaints/new`}
                  className={primaryActionClassName}
                >
                  {t("complaints.title")}
                </Link>
              ) : undefined
            }
          />
        ) : null}
        {(listQuery.data?.items.length ?? 0) > 0 ? (
        <ul className="module-list">
          {(listQuery.data?.items ?? []).map((complaint) => (
            <li key={complaint.id}>
              <Link
                href={`/societies/${societyId}/complaints/${complaint.id}`}
                className="list-row group flex items-start justify-between gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted/50 sm:px-3.5"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1">
                    <p className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                      {complaint.title}
                    </p>
                    <StatusBadge value={complaint.priority} />
                    <StatusBadge value={complaint.status} />
                  </div>
                  <p className="text-xs text-muted-foreground capitalize sm:text-sm">
                    {formatStatus(complaint.category)} ·{" "}
                    {complaint.buildingCode ?? ""}-
                    {complaint.unitNumber ?? ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(complaint.createdAt, intl)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        ) : null}
        <ListPager
          page={listQuery.data?.page ?? page}
          pageSize={listQuery.data?.limit ?? PAGE_SIZE}
          total={listQuery.data?.total ?? 0}
          disabled={listQuery.isFetching}
          onPage={setPage}
        />
      </section>
    </div>
  );
}
