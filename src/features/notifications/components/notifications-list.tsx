"use client";

import Link from "next/link";
import { useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/page-header";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { Button } from "@/components/ui/button";
import { ListPager } from "@/components/ui/list-pager";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { ApiError } from "@/services/api-client";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api";
import { notificationText } from "../present";
import { PushSettings } from "./push-settings";

const PAGE_SIZE = 20;

async function requireToken(): Promise<string> {
  const token = await getBrowserAccessToken();
  if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
  return token;
}

export function NotificationsList({ societyId }: { societyId: string }) {
  const { t, intl } = useI18n();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ["notifications", societyId, page],
    placeholderData: keepPreviousData,
    staleTime: 0,
    queryFn: async () =>
      fetchNotifications(await requireToken(), societyId, {
        page,
        limit: PAGE_SIZE,
      }),
  });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["notifications", societyId] });
    void queryClient.invalidateQueries({ queryKey: ["attention", societyId] });
  };
  const readOne = useMutation({
    mutationFn: async (id: string) =>
      markNotificationRead(await requireToken(), id),
    onSuccess: refresh,
  });
  const readAll = useMutation({
    mutationFn: async () =>
      markAllNotificationsRead(await requireToken(), societyId),
    onSuccess: refresh,
  });

  const items = query.data?.items ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("notifications.title")}
        description={t("notifications.description")}
        actions={
          (query.data?.unread ?? 0) > 0 ? (
            <Button
              type="button"
              variant="outline"
              disabled={readAll.isPending}
              onClick={() => readAll.mutate()}
            >
              {readAll.isPending
                ? t("common.working")
                : t("notifications.markAllRead")}
            </Button>
          ) : undefined
        }
      />
      {readAll.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t("notifications.markFailed")}
        </p>
      ) : null}
      <PushSettings />

      {query.isLoading ? (
        <LoadingSkeleton label={t("notifications.loading")} variant="list" />
      ) : query.isError ? (
        <QueryError
          message={t("notifications.loadFailed")}
          onRetry={() => void query.refetch()}
          retryLabel={t("common.retry")}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={t("notifications.empty")}
          description={t("notifications.emptyHint")}
        />
      ) : (
        <ul className="surface-card divide-y divide-border/60 overflow-hidden">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.path}
                className="flex min-h-14 items-start gap-3 px-4 py-3 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                onClick={() => {
                  if (!item.isRead) readOne.mutate(item.id);
                }}
              >
                <span
                  aria-hidden
                  className={`mt-2 size-2 shrink-0 rounded-full ${
                    item.isRead ? "bg-transparent" : "bg-primary"
                  }`}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block break-words text-sm sm:text-base ${
                      item.isRead ? "text-muted-foreground" : "font-semibold"
                    }`}
                  >
                    {item.isRead ? null : (
                      <span className="sr-only">{t("work.unread")}: </span>
                    )}
                    {notificationText(item, t)}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {formatDateTime(item.createdAt, intl)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ListPager
        page={page}
        pageSize={PAGE_SIZE}
        total={query.data?.total ?? 0}
        disabled={query.isFetching}
        onPage={setPage}
      />
    </div>
  );
}
