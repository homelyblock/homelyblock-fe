import type { AppNotification } from "./types";

/** API notification type → message catalog key. */
export const NOTIFICATION_MESSAGE_KEYS: Record<string, string> = {
  "visitor.walk_in_pending": "notifications.walkInPending",
  "visitor.approved": "notifications.visitorApproved",
  "visitor.rejected": "notifications.visitorRejected",
  "visitor.checked_in": "notifications.visitorCheckedIn",
  "notice.published": "notifications.noticePublished",
  "bill.published": "notifications.billPublished",
  "bill.due_soon": "notifications.billDueSoon",
  "bill.overdue": "notifications.billOverdue",
  "payment.recorded": "notifications.paymentRecorded",
  "payment.reversed": "notifications.paymentReversed",
  "complaint.created": "notifications.complaintCreated",
  "complaint.updated": "notifications.complaintUpdated",
  "complaint.assigned": "notifications.complaintAssigned",
  "complaint.commented": "notifications.complaintCommented",
  "regular_access.requested": "notifications.regularRequested",
  "regular_access.updated": "notifications.regularUpdated",
};

type Translate = (key: string, vars?: Record<string, string | number>) => string;

export function notificationText(
  notification: Pick<AppNotification, "type" | "params">,
  t: Translate,
): string {
  const key = NOTIFICATION_MESSAGE_KEYS[notification.type];
  // A newer API can send a type this build does not know yet.
  if (!key) return t("notifications.generic");
  const { status, ...params } = notification.params;
  return t(key, {
    ...params,
    ...(status ? { status: t(`status.${status}`) } : {}),
  });
}

/** Unread badge text. Large counts would not fit the bell. */
export function badgeLabel(count: number): string {
  return count > 99 ? "99+" : String(count);
}

export function societyIdFromPath(pathname: string): string | null {
  const id = /^\/societies\/([^/]+)/.exec(pathname)?.[1];
  return id && id !== "new" ? id : null;
}
