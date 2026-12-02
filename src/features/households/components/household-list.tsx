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
        description={t("work.householdIntro")}
        actions={
          query.data?.primaryUnitId ? (
            <Link
              href={`/societies/${societyId}/household/new`}
              className={primaryActionClassName}
            >
              {t("work.addMember")}
            </Link>
          ) : null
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
        query.data?.primaryUnitId ? (
          <EmptyState
            title={t("work.noHouseholdYet")}
            description={t("work.noHouseholdHint")}
            action={
              <Link
                href={`/societies/${societyId}/household/new`}
                className={primaryActionClassName}
              >
                {t("work.addMember")}
              </Link>
            }
          />
        ) : (
          <EmptyState title={t("dashboard.noPrimaryUnit")} />
        )
      ) : null}

      {(query.data?.items.length ?? 0) > 0 ? (
        <ul className="module-list">
          {query.data?.items.map((member) => (
            <li key={member.id}>
              <div className="list-row px-3 py-2.5 sm:px-3.5">
                <EntityIdentity
                  title={member.name}
                  subtitle={
                    <>
                      {t(`status.${member.relationship}`)}
                      {member.phone ? ` · ${formatIndianPhone(member.phone)}` : ""}
                      {!member.isActive ? ` · ${t("status.INACTIVE")}` : ""}
                    </>
                  }
                  showAvatar
                  trailing={
                    member.isActive ? (
                      <Link
                        href={`/societies/${societyId}/household/${member.id}/edit`}
                        className="inline-flex h-9 items-center px-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {t("common.edit")}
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
