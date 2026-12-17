"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { LoadingSkeleton, QueryError } from "@/components/layout/status-views";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import {
  ResourceListPage,
  toolbarControlClassName,
} from "@/components/ui/resource-list-page";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchNotices } from "../api";
import type { Notice, NoticeStatus } from "../types";

const PAGE_SIZE = 10;
const STATUSES: NoticeStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

type NoticesListProps = {
  societyId: string;
  canManage: boolean;
};

export function NoticesList(props: NoticesListProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={
        <LoadingSkeleton label={t("work.loadingNotices")} variant="list" />
      }
    >
      <NoticesListInner {...props} />
    </Suspense>
  );
}

function NoticesListInner({ societyId, canManage }: NoticesListProps) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const { status, setStatus } = useListStatusParam(STATUSES);
  const [page, setPage] = useState(1);
  const getRowId = useCallback((row: Notice) => row.id, []);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const query = useQuery({
    queryKey: ["notices", societyId, status || "all", page],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchNotices(token, societyId, {
        status: status || undefined,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const notices = query.data?.items ?? [];
  const selection = useResourceSelection(notices, getRowId);
  const addHref = canManage
    ? `/societies/${societyId}/notices/new`
    : undefined;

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
              {t(`status.${row.category}`)}
            </p>
          </div>
        ),
      },
      {
        id: "category",
        header: "Category",
        mobile: "detail",
        cell: (row) => t(`status.${row.category}`),
      },
      {
        id: "audience",
        header: "Audience",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => t(`status.${row.audienceType}`),
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge value={row.status} />
            {row.isRead === false ? (
              <Badge tone="info">{t("work.unread")}</Badge>
            ) : null}
            {row.isRead ? (
              <Badge tone="neutral">{t("work.read")}</Badge>
            ) : null}
          </div>
        ),
      },
      {
        id: "when",
        header: "When",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => {
          const dateLabel =
            row.status === "PUBLISHED" && row.publishedAt
              ? formatDateTime(row.publishedAt, intl)
              : row.status === "DRAFT"
                ? t("status.DRAFT")
                : formatDateTime(row.updatedAt ?? row.publishedAt, intl);
          return (
            <span className="text-muted-foreground">{dateLabel}</span>
          );
        },
      },
    ],
    [intl, t],
  );

  return (
    <ResourceListPage
      title={t("work.noticesTitle")}
      description={
        canManage ? t("work.noticesAdmin") : t("work.noticesResident")
      }
      filters={
        canManage ? (
          <select
            aria-label={t("directory.status")}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as NoticeStatus | "");
              selection.clearSelection();
            }}
            className={toolbarControlClassName}
          >
            <option value="">{t("work.all")}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`status.${value}`)}
              </option>
            ))}
          </select>
        ) : undefined
      }
      toolbarActions={({ mobileFiltersButton }) => (
        <ResourceCrudActions
          addHref={addHref}
          addLabel={t("work.createNotice")}
          afterAdd={mobileFiltersButton}
          canView={selection.hasSelection}
          canEdit={
            canManage &&
            selection.hasSelection &&
            selection.selected?.status === "DRAFT"
          }
          onView={() => {
            if (!selection.selected) return;
            router.push(
              `/societies/${societyId}/notices/${selection.selected.id}`,
            );
          }}
          onEdit={
            canManage && selection.selected?.status === "DRAFT"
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
        page: query.data?.page ?? page,
        pageSize: query.data?.limit ?? PAGE_SIZE,
        total: query.data?.total ?? 0,
        disabled: query.isFetching,
        onPage: (next) => {
          setPage(next);
          selection.clearSelection();
        },
      }}
    >
      <DataGrid
        rows={notices}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        loading={query.isLoading}
        loadingLabel={t("work.loadingNotices")}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle={status ? t("work.noNoticesFilter") : t("work.noNotices")}
        emptyDescription={
          status
            ? undefined
            : canManage
              ? t("work.noticesAdmin")
              : t("work.noticesResident")
        }
        emptyAction={
          addHref && !status ? (
            <Link href={addHref} className={primaryActionClassName}>
              {t("work.createNotice")}
            </Link>
          ) : undefined
        }
        error={
          query.isError ? (
            <QueryError
              message={
                query.error instanceof ApiError
                  ? query.error.message
                  : t("work.noticesFailed")
              }
              onRetry={() => void query.refetch()}
              retryLabel={t("common.retry")}
            />
          ) : undefined
        }
      />
    </ResourceListPage>
  );
}
