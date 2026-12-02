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
import { Badge, StatusBadge } from "@/components/ui/badge";
import {
  filterControlClassName,
  primaryActionClassName,
} from "@/components/ui/control";
import { ListPager } from "@/components/ui/list-pager";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchNotices } from "../api";
import type { NoticeStatus } from "../types";

const PAGE_SIZE = 20;
const STATUSES: NoticeStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

type NoticesListProps = {
  societyId: string;
  canManage: boolean;
};

export function NoticesList(props: NoticesListProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("work.loadingNotices")} variant="list" />}
    >
      <NoticesListInner {...props} />
    </Suspense>
  );
}

function NoticesListInner({ societyId, canManage }: NoticesListProps) {
  const { t, intl } = useI18n();
  const { status, setStatus } = useListStatusParam(STATUSES);
  const [page, setPage] = useState(1);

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

  return (
    <div className="module-stack">
      <PageHeader
        title={t("work.noticesTitle")}
        description={
          canManage ? t("work.noticesAdmin") : t("work.noticesResident")
        }
        actions={
          canManage ? (
            <Link
              href={`/societies/${societyId}/notices/new`}
              className={primaryActionClassName}
            >
              {t("work.createNotice")}
            </Link>
          ) : undefined
        }
      />

      {canManage ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[10rem] flex-1 space-y-1.5 sm:max-w-xs sm:flex-none">
            <label
              htmlFor="notice-status-filter"
              className="block text-sm font-medium text-foreground"
            >
              {t("directory.status")}
            </label>
            <select
              id="notice-status-filter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as NoticeStatus | "");
              }}
              className={`${filterControlClassName} w-full`}
            >
              <option value="">{t("work.all")}</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`status.${value}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      {query.isLoading ? (
        <LoadingSkeleton label={t("work.loadingNotices")} variant="list" />
      ) : null}
      {query.isError ? (
        <QueryError
          message={
            query.error instanceof ApiError
              ? query.error.message
              : t("work.noticesFailed")
          }
          onRetry={() => void query.refetch()}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {!query.isLoading && !query.isError && notices.length === 0 ? (
        <EmptyState
          title={status ? t("work.noNoticesFilter") : t("work.noNotices")}
          description={
            status
              ? undefined
              : canManage
                ? t("work.noticesAdmin")
                : t("work.noticesResident")
          }
          action={
            canManage && !status ? (
              <Link
                href={`/societies/${societyId}/notices/new`}
                className={primaryActionClassName}
              >
                {t("work.createNotice")}
              </Link>
            ) : undefined
          }
        />
      ) : null}

      {notices.length > 0 ? (
        <ul className="module-list">
          {notices.map((notice) => {
            const dateLabel =
              notice.status === "PUBLISHED" && notice.publishedAt
                ? formatDateTime(notice.publishedAt, intl)
                : notice.status === "DRAFT"
                  ? t("status.DRAFT")
                  : formatDateTime(notice.updatedAt ?? notice.publishedAt, intl);
            return (
              <li key={notice.id}>
                <Link
                  href={`/societies/${societyId}/notices/${notice.id}`}
                  className="list-row group flex items-start justify-between gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted/50 sm:px-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <p className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                        {notice.title}
                      </p>
                      <StatusBadge value={notice.status} />
                      {notice.isRead === false ? (
                        <Badge tone="info">{t("work.unread")}</Badge>
                      ) : null}
                      {notice.isRead ? (
                        <Badge tone="neutral">{t("work.read")}</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {t(`status.${notice.category}`)} ·{" "}
                      {t(`status.${notice.audienceType}`)}
                    </p>
                    <p className="text-xs text-muted-foreground">{dateLabel}</p>
                  </div>
                </Link>
              </li>
            );
          })}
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
