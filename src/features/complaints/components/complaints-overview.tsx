"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { LoadingSkeleton, QueryError } from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import {
  ResourceListPage,
  toolbarControlClassName,
} from "@/components/ui/resource-list-page";
import { formatStatus } from "@/components/ui/status-tone";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchComplaintDashboard, fetchComplaints } from "../api";
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from "../types";

const PAGE_SIZE = 10;
const COMPLAINT_STATUSES: ComplaintStatus[] = [
  "OPEN",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "REOPENED",
];
const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  "PLUMBING",
  "ELECTRICAL",
  "CLEANING",
  "LIFT",
  "SECURITY",
  "PARKING",
  "GENERAL",
  "OTHER",
];
const COMPLAINT_PRIORITIES: ComplaintPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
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
  const router = useRouter();
  const { status, setStatus } = useListStatusParam(COMPLAINT_STATUSES);
  const [category, setCategory] = useState<ComplaintCategory | "">("");
  const [priority, setPriority] = useState<ComplaintPriority | "">("");
  const [page, setPage] = useState(1);
  const getRowId = useCallback((row: Complaint) => row.id, []);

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

  const items = listQuery.data?.items ?? [];
  const selection = useResourceSelection(items, getRowId);
  const filtersActive = Boolean(status || category || priority);
  const addHref = !canManage
    ? `/societies/${societyId}/complaints/new`
    : undefined;

  function resetToFirstPage() {
    setPage(1);
    selection.clearSelection();
  }

  const columns = useMemo<DataGridColumn<Complaint>[]>(
    () => [
      {
        id: "title",
        header: "Complaint",
        mobile: "primary",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{row.title}</p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {formatStatus(row.category)}
              {row.unitNumber
                ? ` · ${row.buildingCode ?? ""}-${row.unitNumber}`
                : ""}
            </p>
          </div>
        ),
      },
      {
        id: "category",
        header: t("complaints.category"),
        mobile: "detail",
        cell: (row) => formatStatus(row.category),
      },
      {
        id: "unit",
        header: "Unit",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) =>
          row.unitNumber
            ? `${row.buildingCode ?? ""}-${row.unitNumber}`
            : "—",
      },
      {
        id: "priority",
        header: t("complaints.priority"),
        mobile: "detail",
        cell: (row) => <StatusBadge value={row.priority} />,
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (row) => <StatusBadge value={row.status} />,
      },
      {
        id: "created",
        header: "Created",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => (
          <span className="text-muted-foreground">
            {formatDateTime(row.createdAt, intl)}
          </span>
        ),
      },
    ],
    [intl, t],
  );

  return (
    <div className="module-stack">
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
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {[
                ["Total", dashboardQuery.data.total],
                ["Open", dashboardQuery.data.open],
                ["In progress", dashboardQuery.data.inProgress],
                ["Resolved", dashboardQuery.data.resolved],
                ["High / urgent", dashboardQuery.data.highOrUrgent],
              ].map(([label, value]) => (
                <div key={String(label)} className="metric-tile">
                  <p className="type-caption text-muted-foreground">{label}</p>
                  <p className="type-metric mt-1 text-foreground">{value}</p>
                </div>
              ))}
              <div className="metric-tile sm:col-span-2 lg:col-span-3 xl:col-span-5">
                <p className="type-caption text-muted-foreground">By category</p>
                <p className="mt-1 text-sm text-foreground">
                  {dashboardQuery.data.byCategory.length === 0
                    ? "No complaints yet."
                    : dashboardQuery.data.byCategory
                        .map(
                          (row) =>
                            `${formatStatus(row.category)} ${row.count}`,
                        )
                        .join(" · ")}
                </p>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <ResourceListPage
        title={
          canManage ? t("work.complaintsTitle") : t("work.complaintsMine")
        }
        description={
          canManage
            ? t("work.complaintsAdminHelp")
            : t("work.complaintsResidentHelp")
        }
        filters={
          <>
            <select
              aria-label="Status filter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ComplaintStatus | "");
                selection.clearSelection();
              }}
              className={toolbarControlClassName}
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
                resetToFirstPage();
              }}
              className={toolbarControlClassName}
            >
              <option value="">{t("work.allCategories")}</option>
              {COMPLAINT_CATEGORIES.map((value) => (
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
                resetToFirstPage();
              }}
              className={toolbarControlClassName}
            >
              <option value="">{t("work.allPriorities")}</option>
              {COMPLAINT_PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {formatStatus(value)}
                </option>
              ))}
            </select>
          </>
        }
        toolbarActions={({ mobileFiltersButton }) => (
          <ResourceCrudActions
            addHref={addHref}
            addLabel={t("complaints.title")}
            afterAdd={mobileFiltersButton}
            canView={selection.hasSelection}
            onView={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/complaints/${selection.selected.id}`,
              );
            }}
          />
        )}
        pagination={{
          page: listQuery.data?.page ?? page,
          pageSize: listQuery.data?.limit ?? PAGE_SIZE,
          total: listQuery.data?.total ?? 0,
          disabled: listQuery.isFetching,
          onPage: (next) => {
            setPage(next);
            selection.clearSelection();
          },
        }}
      >
        <DataGrid
          rows={items}
          columns={columns}
          getRowId={getRowId}
          selectedId={selection.selectedId}
          onSelect={selection.setSelected}
          loading={listQuery.isLoading}
          loadingLabel={t("work.loading")}
          refreshing={listQuery.isFetching && !listQuery.isLoading}
          emptyTitle={
            filtersActive
              ? t("work.noComplaintsFiltered")
              : t("dashboard.noComplaints")
          }
          emptyDescription={
            filtersActive
              ? t("work.noComplaintsFilteredHint")
              : canManage
                ? undefined
                : t("work.noComplaintsResidentHint")
          }
          emptyAction={
            addHref ? (
              <Link href={addHref} className={primaryActionClassName}>
                {t("complaints.title")}
              </Link>
            ) : undefined
          }
          error={
            listQuery.isError ? (
              <QueryError
                message={
                  listQuery.error instanceof ApiError
                    ? listQuery.error.message
                    : t("work.loadFailed")
                }
                onRetry={() => void listQuery.refetch()}
                retryLabel={t("common.retry")}
              />
            ) : undefined
          }
        />
      </ResourceListPage>
    </div>
  );
}
