"use client";

import Link from "next/link";
import { formatDateTime } from "@/lib/format-date";
import { EmptyState } from "@/components/layout/status-views";
import { useI18n } from "@/i18n/provider";
import { activityHref } from "../links";
import type { DashboardActivityItem } from "../types";

type ActivityListProps = {
  societyId: string;
  items: DashboardActivityItem[];
  emptyMessage: string;
};

const ACTIVITY_KEYS: Record<string, string> = {
  "notice.publish": "dashboard.activityNoticePublished",
  "visitor.approve": "dashboard.activityVisitorApproved",
  "visitor.check_in": "dashboard.activityVisitorCheckedIn",
  "visitor.check_out": "dashboard.activityVisitorCheckedOut",
  "complaint.create": "dashboard.activityComplaintCreated",
  "complaint.open": "dashboard.activityComplaintOpen",
  "complaint.acknowledged": "dashboard.activityComplaintAcknowledged",
  "complaint.in_progress": "dashboard.activityComplaintInProgress",
  "complaint.resolved": "dashboard.activityComplaintResolved",
  "complaint.closed": "dashboard.activityComplaintClosed",
  "complaint.reopened": "dashboard.activityComplaintReopened",
  "maintenance_bill.publish": "dashboard.activityBillPublished",
  "maintenance_bills.publish_period": "dashboard.activityBillsPublished",
  "maintenance_payment.record": "dashboard.activityPaymentRecorded",
  "membership.create": "dashboard.activityMembershipCreated",
  "membership.update": "dashboard.activityMembershipUpdated",
  "notice.unread": "dashboard.activityUnreadNotice",
  "notice.published": "dashboard.activityNotice",
  "complaint.recent": "dashboard.activityComplaintLine",
  "visitor.recent": "dashboard.activityVisitorLine",
  "payment.recorded": "dashboard.activityPaymentLine",
};

export function ActivityList({
  societyId,
  items,
  emptyMessage,
}: ActivityListProps) {
  const { t, intl } = useI18n();

  if (items.length === 0) {
    return <EmptyState title={emptyMessage} />;
  }

  return (
    <ul className="module-list">
      {items.map((item) => {
        const href = activityHref(societyId, item);
        const content = (
          <>
            <p className="text-sm text-foreground">{activityTitle(item, t)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatDateTime(item.occurredAt, intl)}
            </p>
          </>
        );
        return (
          <li key={item.id}>
            {href ? (
              <Link
                href={href}
                className="list-row block px-3 py-2.5 transition-colors hover:bg-muted/50 sm:px-3.5"
              >
                {content}
              </Link>
            ) : (
              <div className="list-row px-3 py-2.5 sm:px-3.5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function activityTitle(
  item: DashboardActivityItem,
  t: (key: string, vars?: Record<string, string | number>) => string,
): string {
  const key = ACTIVITY_KEYS[item.type];
  if (!key) return item.title;
  const translated = t(key, {
    subject: item.subject ?? "",
    status: item.status ? t(`status.${item.status}`) : "",
  });
  return translated === key ? item.title : translated;
}
