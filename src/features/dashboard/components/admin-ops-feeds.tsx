"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { QueryError } from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName, toolbarControlClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { formatStatus } from "@/components/ui/status-tone";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchComplaints } from "@/features/complaints/api";
import type { Complaint, ComplaintStatus } from "@/features/complaints/types";
import { fetchNotices } from "@/features/notices/api";
import type { Notice, NoticeStatus } from "@/features/notices/types";
import { fetchVisitors } from "@/features/visitors/api";
import type { Visitor, VisitorStatus } from "@/features/visitors/types";
import { formatDateTime } from "@/lib/format-date";
import { useI18n } from "@/i18n/provider";
import { cn } from "cn";
import { ApiError } from "@/services/api-client";
import { fetchDashboardActivity } from "../api";
import { activityHref } from "../links";
import type { DashboardActivityItem } from "../types";
import { activityTitle } from "./activity-list";

/** Keep short enough that a full page fits without an inner list scroll. */
const PAGE_SIZE = 5;
const FEED_GRID_HEIGHT = "max-h-none";

const COMPLAINT_STATUSES: ComplaintStatus[] = [
  "OPEN",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "REOPENED",
];

const VISITOR_STATUSES: VisitorStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
  "EXPIRED",
];

const NOTICE_STATUSES: NoticeStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

type FeedKey = "complaints" | "visitors" | "notices" | "activity";

type AdminOpsFeedsProps = {
  societyId: string;
};

export function AdminOpsFeeds({ societyId }: AdminOpsFeedsProps) {
  const { t } = useI18n();
  const [feed, setFeed] = useState<FeedKey>("activity");

  const tabs: Array<{ key: FeedKey; label: string }> = [
    { key: "activity", label: t("dashboard.recentActivity") },
    { key: "complaints", label: t("dashboard.complaints") },
    { key: "visitors", label: t("dashboard.visitors") },
    { key: "notices", label: t("dashboard.notices") },
  ];

  return (
    <section className="surface-card space-y-3 px-3 py-3 sm:px-4 sm:py-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="type-section text-foreground">
              {t("dashboard.latest")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("dashboard.latestHelp")}
            </p>
          </div>
        </div>
        <div
          role="tablist"
          aria-label={t("dashboard.latest")}
          className="flex w-full gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/20 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={feed === tab.key}
              className={cn(
                "h-9 min-h-9 shrink-0 flex-1 rounded-lg px-2.5 text-xs font-medium transition-colors sm:text-sm",
                feed === tab.key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
              onClick={() => setFeed(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feed === "complaints" ? (
        <ComplaintsFeed societyId={societyId} />
      ) : null}
      {feed === "visitors" ? <VisitorsFeed societyId={societyId} /> : null}
      {feed === "notices" ? <NoticesFeed societyId={societyId} /> : null}
      {feed === "activity" ? <ActivityFeed societyId={societyId} /> : null}
    </section>
  );
}

function ComplaintsFeed({ societyId }: { societyId: string }) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const [status, setStatus] = useState<ComplaintStatus | "">("");
  const [page, setPage] = useState(1);
  const getRowId = (row: Complaint) => row.id;

  const listQuery = useQuery({
    queryKey: ["dashboard-feed", "complaints", societyId, status || "all", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchComplaints(token, societyId, {
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
      });
    },
  });

  const items = listQuery.data?.items ?? [];
  const selection = useResourceSelection(items, getRowId);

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
        id: "priority",
        header: t("complaints.priority"),
        mobile: "detail",
        hideBelowMd: true,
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
    <ResourceListPage
      embedded
      filters={
        <select
          aria-label="Status"
          value={status}
          className={toolbarControlClassName}
          onChange={(event) => {
            setStatus(event.target.value as ComplaintStatus | "");
            setPage(1);
            selection.clearSelection();
          }}
        >
          <option value="">{t("work.allStatuses")}</option>
          {COMPLAINT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
      }
      toolbarActions={({ mobileFiltersButton }) => (
        <ResourceCrudActions
          addHref={`/societies/${societyId}/complaints/new`}
          addLabel={t("common.new")}
          afterAdd={mobileFiltersButton}
          canView={selection.hasSelection}
          onView={
            selection.hasSelection
              ? () => {
                  if (!selection.selected) return;
                  router.push(
                    `/societies/${societyId}/complaints/${selection.selected.id}`,
                  );
                }
              : undefined
          }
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
        maxHeightClassName={FEED_GRID_HEIGHT}
        emptyTitle={t("dashboard.noComplaints")}
        emptyAction={
          <Link
            href={`/societies/${societyId}/complaints/new`}
            className={primaryActionClassName}
          >
            {t("complaints.submit")}
          </Link>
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
  );
}

function VisitorsFeed({ societyId }: { societyId: string }) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const [status, setStatus] = useState<VisitorStatus | "">("");
  const [page, setPage] = useState(1);
  const getRowId = (row: Visitor) => row.id;

  const listQuery = useQuery({
    queryKey: ["dashboard-feed", "visitors", societyId, status || "all", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchVisitors(token, societyId, {
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
      });
    },
  });

  const items = listQuery.data?.items ?? [];
  const selection = useResourceSelection(items, getRowId);

  const columns = useMemo<DataGridColumn<Visitor>[]>(
    () => [
      {
        id: "name",
        header: "Visitor",
        mobile: "primary",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {row.visitorName}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {row.unitNumber ?? row.purpose}
            </p>
          </div>
        ),
      },
      {
        id: "unit",
        header: "Unit",
        mobile: "detail",
        cell: (row) =>
          row.unitNumber
            ? `${row.buildingCode ? `${row.buildingCode} · ` : ""}${row.unitNumber}`
            : "—",
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (row) => <StatusBadge value={row.status} />,
      },
      {
        id: "expected",
        header: "Expected",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => (
          <span className="text-muted-foreground">
            {formatDateTime(row.expectedAt, intl)}
          </span>
        ),
      },
    ],
    [intl],
  );

  return (
    <ResourceListPage
      embedded
      filters={
        <select
          aria-label="Status"
          value={status}
          className={toolbarControlClassName}
          onChange={(event) => {
            setStatus(event.target.value as VisitorStatus | "");
            setPage(1);
            selection.clearSelection();
          }}
        >
          <option value="">{t("work.allStatuses")}</option>
          {VISITOR_STATUSES.map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
      }
      toolbarActions={({ mobileFiltersButton }) => (
        <ResourceCrudActions
          addHref={`/societies/${societyId}/visitors/expected`}
          addLabel={t("common.new")}
          afterAdd={mobileFiltersButton}
          canView={selection.hasSelection}
          onView={
            selection.hasSelection
              ? () => {
                  if (!selection.selected) return;
                  router.push(
                    `/societies/${societyId}/visitors/${selection.selected.id}`,
                  );
                }
              : undefined
          }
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
        maxHeightClassName={FEED_GRID_HEIGHT}
        emptyTitle={t("dashboard.noVisitors")}
        emptyAction={
          <Link
            href={`/societies/${societyId}/visitors/expected`}
            className={primaryActionClassName}
          >
            {t("common.new")}
          </Link>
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
  );
}

function NoticesFeed({ societyId }: { societyId: string }) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const [status, setStatus] = useState<NoticeStatus | "">("");
  const [page, setPage] = useState(1);
  const getRowId = (row: Notice) => row.id;

  const listQuery = useQuery({
    queryKey: ["dashboard-feed", "notices", societyId, status || "all", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchNotices(token, societyId, {
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
      });
    },
  });

  const items = listQuery.data?.items ?? [];
  const selection = useResourceSelection(items, getRowId);

  const columns = useMemo<DataGridColumn<Notice>[]>(
    () => [
      {
        id: "title",
        header: "Notice",
        mobile: "primary",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{row.title}</p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {formatStatus(row.category)}
            </p>
          </div>
        ),
      },
      {
        id: "category",
        header: "Category",
        mobile: "detail",
        cell: (row) => formatStatus(row.category),
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (row) => <StatusBadge value={row.status} />,
      },
      {
        id: "published",
        header: "Published",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => (
          <span className="text-muted-foreground">
            {row.publishedAt
              ? formatDateTime(row.publishedAt, intl)
              : formatDateTime(row.createdAt, intl)}
          </span>
        ),
      },
    ],
    [intl],
  );

  return (
    <ResourceListPage
      embedded
      filters={
        <select
          aria-label="Status"
          value={status}
          className={toolbarControlClassName}
          onChange={(event) => {
            setStatus(event.target.value as NoticeStatus | "");
            setPage(1);
            selection.clearSelection();
          }}
        >
          <option value="">{t("work.allStatuses")}</option>
          {NOTICE_STATUSES.map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
      }
      toolbarActions={({ mobileFiltersButton }) => (
        <ResourceCrudActions
          addHref={`/societies/${societyId}/notices/new`}
          addLabel={t("common.new")}
          afterAdd={mobileFiltersButton}
          canView={selection.hasSelection}
          canEdit={
            selection.hasSelection && selection.selected?.status === "DRAFT"
          }
          onView={
            selection.hasSelection
              ? () => {
                  if (!selection.selected) return;
                  router.push(
                    `/societies/${societyId}/notices/${selection.selected.id}`,
                  );
                }
              : undefined
          }
          onEdit={
            selection.hasSelection && selection.selected?.status === "DRAFT"
              ? () => {
                  if (!selection.selected) return;
                  router.push(
                    `/societies/${societyId}/notices/${selection.selected.id}/edit`,
                  );
                }
              : undefined
          }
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
        maxHeightClassName={FEED_GRID_HEIGHT}
        emptyTitle={t("dashboard.noNotices")}
        emptyAction={
          <Link
            href={`/societies/${societyId}/notices/new`}
            className={primaryActionClassName}
          >
            {t("dashboard.createNotice")}
          </Link>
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
  );
}

function ActivityFeed({ societyId }: { societyId: string }) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const getRowId = (row: DashboardActivityItem) => row.id;

  const listQuery = useQuery({
    queryKey: ["dashboard-feed", "activity", societyId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchDashboardActivity(token, societyId, 30);
    },
  });

  const allItems = Array.isArray(listQuery.data) ? listQuery.data : [];
  const total = allItems.length;
  const pageItems = allItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selection = useResourceSelection(pageItems, getRowId);

  const columns = useMemo<DataGridColumn<DashboardActivityItem>[]>(
    () => [
      {
        id: "title",
        header: "Activity",
        mobile: "primary",
        cell: (row) => (
          <p className="truncate font-semibold text-foreground">
            {activityTitle(row, t)}
          </p>
        ),
      },
      {
        id: "when",
        header: "When",
        mobile: "detail",
        cell: (row) => (
          <span className="text-muted-foreground">
            {formatDateTime(row.occurredAt, intl)}
          </span>
        ),
      },
    ],
    [intl, t],
  );

  return (
    <ResourceListPage
      embedded
      toolbarActions={
        selection.hasSelection ? (
          <ResourceCrudActions
            canView
            onView={() => {
              if (!selection.selected) return;
              const href = activityHref(societyId, selection.selected);
              if (href) router.push(href);
            }}
          />
        ) : null
      }
      pagination={{
        page,
        pageSize: PAGE_SIZE,
        total,
        disabled: listQuery.isFetching,
        onPage: (next) => {
          setPage(next);
          selection.clearSelection();
        },
      }}
    >
      <DataGrid
        rows={pageItems}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        loading={listQuery.isLoading}
        loadingLabel={t("work.loading")}
        refreshing={listQuery.isFetching && !listQuery.isLoading}
        maxHeightClassName={FEED_GRID_HEIGHT}
        emptyTitle={t("dashboard.noActivity")}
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
  );
}
