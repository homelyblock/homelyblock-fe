"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/page-header";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { primaryActionClassName } from "@/components/ui/control";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { formatIndianPhone } from "@/lib/indian-phone";
import { fetchOwnHousehold } from "../api";

type HouseholdListProps = {
  societyId: string;
};

export function HouseholdList({ societyId }: HouseholdListProps) {
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ["household", societyId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchOwnHousehold(token, societyId, false);
    },
  });

  return (
    <div className="module-stack">
      <PageHeader
        title={t("work.myHousehold")}
        description="Family and other occupants for your unit. Household members do not get login accounts."
        actions={
          <Link
            href={`/societies/${societyId}/household/new`}
            className={primaryActionClassName}
          >
            Add member
          </Link>
        }
      />

      {query.isLoading ? (
        <LoadingSkeleton label={t("work.loading")} variant="list" />
      ) : null}
      {query.isError ? (
        <QueryError
          message={
            query.error instanceof ApiError
              ? query.error.message
              : t("work.loadFailed")
          }
          onRetry={() => void query.refetch()}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {!query.isLoading &&
      !query.isError &&
      (query.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          title="No household members yet"
          description="Add family members who share your unit."
          action={
            <Link
              href={`/societies/${societyId}/household/new`}
              className={primaryActionClassName}
            >
              Add member
            </Link>
          }
        />
      ) : null}

      {(query.data?.items.length ?? 0) > 0 ? (
        <ul className="module-list">
          {query.data?.items.map((member) => (
            <li key={member.id}>
              <div className="list-row px-3.5 py-3 sm:px-4">
                <EntityIdentity
                  title={member.name}
                  subtitle={
                    <>
                      {member.relationship.replaceAll("_", " ")}
                      {member.phone ? ` · ${formatIndianPhone(member.phone)}` : ""}
                      {!member.isActive ? " · Inactive" : ""}
                    </>
                  }
                  showAvatar
                  trailing={
                    member.isActive ? (
                      <Link
                        href={`/societies/${societyId}/household/${member.id}/edit`}
                        className="inline-flex min-h-11 items-center text-sm font-medium text-foreground underline-offset-4 hover:underline md:min-h-0"
                      >
                        Edit
                      </Link>
                    ) : null
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
