"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Bell } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { fetchUnreadCount } from "../api";
import { badgeLabel } from "../present";
import { syncPush } from "../push";

const POLL_MS = 30_000;

export function NotificationBell({ societyId }: { societyId: string }) {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const { data: unread = 0 } = useQuery({
    // Shares the list's prefix, so marking something read refreshes the badge.
    queryKey: ["notifications", societyId, "unread"],
    staleTime: POLL_MS,
    refetchInterval: POLL_MS,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      return token ? fetchUnreadCount(token, societyId) : 0;
    },
  });
  const label =
    unread > 0
      ? t("notifications.bellUnread", { count: unread })
      : t("notifications.title");

  useEffect(() => {
    void syncPush(locale);
  }, [locale]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // The worker reports each push, so an open app updates at once.
    function onMessage(event: MessageEvent) {
      if ((event.data as { type?: string } | null)?.type !== "HB_PUSH") return;
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [queryClient]);

  return (
    <Link
      href={`/societies/${societyId}/notifications`}
      aria-label={label}
      title={label}
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Bell aria-hidden className="size-5" />
      {unread > 0 ? (
        <span
          aria-hidden
          className="absolute right-0.5 top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-[var(--theme-bg)]"
        >
          {badgeLabel(unread)}
        </span>
      ) : null}
    </Link>
  );
}
