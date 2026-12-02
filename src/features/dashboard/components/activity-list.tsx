import Link from "next/link";
import { formatDateTime } from "@/lib/format-date";
import { EmptyState } from "@/components/layout/status-views";
import { activityHref } from "../links";
import type { DashboardActivityItem } from "../types";

type ActivityListProps = {
  societyId: string;
  items: DashboardActivityItem[];
  emptyMessage: string;
};

export function ActivityList({
  societyId,
  items,
  emptyMessage,
}: ActivityListProps) {
  if (items.length === 0) {
    return <EmptyState title={emptyMessage} />;
  }

  return (
    <ul className="module-list">
      {items.map((item) => {
        const href = activityHref(societyId, item);
        const content = (
          <>
            <p className="text-sm text-foreground">{item.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatDateTime(item.occurredAt)}
            </p>
          </>
        );
        return (
          <li key={item.id}>
            {href ? (
              <Link
                href={href}
                className="list-row block px-3.5 py-2.5 transition-colors hover:bg-muted/50 sm:px-4"
              >
                {content}
              </Link>
            ) : (
              <div className="list-row px-3.5 py-2.5 sm:px-4">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
