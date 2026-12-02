"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { filterControlClassName } from "@/components/ui/control";
import { ListPager } from "@/components/ui/list-pager";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { fetchSocietyHouseholds } from "../api";

const PAGE_SIZE = 20;

type ResidentsDirectoryProps = {
  societyId: string;
};

export function ResidentsDirectory({ societyId }: ResidentsDirectoryProps) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const search = debouncedQuery.length > 0 ? debouncedQuery : undefined;

  const listQuery = useQuery({
    queryKey: ["society-households", societyId, search ?? "", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchSocietyHouseholds(token, societyId, {
        q: search,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const items = listQuery.data?.items ?? [];

  return (
    <div className="module-stack">
      <PageHeader
        title="Resident directory"
        description="Society-scoped occupancy and household members. Not a platform-wide user directory."
      />

      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(1);
        }}
        placeholder="Search by name or email"
        aria-label="Search residents"
        className={`${filterControlClassName} w-full sm:max-w-md`}
      />

      {listQuery.isLoading ? (
        <LoadingSkeleton label="Loading residents…" variant="list" />
      ) : null}
      {listQuery.isError ? (
        <QueryError
          message={
            listQuery.error instanceof ApiError
              ? listQuery.error.message
              : "Unable to load residents."
          }
          onRetry={() => void listQuery.refetch()}
          retryLabel="Retry"
        />
      ) : null}
      {!listQuery.isLoading && !listQuery.isError && items.length === 0 ? (
        <EmptyState
          title={search ? "No residents match this search." : "No residents yet."}
        />
      ) : null}

      {items.length > 0 ? (
        <ul className="module-list">
          {items.map((item) => (
            <li key={item.membershipId}>
              <div className="list-row space-y-1.5 px-3 py-2.5 sm:px-3.5">
                <EntityIdentity
                  title={item.displayName}
                  subtitle={
                    <>
                      {item.role.replaceAll("_", " ")} · {item.status}
                      {item.buildingName && item.primaryUnitNumber
                        ? ` · ${item.buildingName} ${item.primaryUnitNumber}`
                        : " · No primary unit"}
                      {` · ${item.activeHouseholdCount} household`}
                    </>
                  }
                  showAvatar
                  trailing={
                    item.primaryUnitId ? (
                      <Link
                        href={`/societies/${societyId}/residents/units/${item.primaryUnitId}`}
                        className="inline-flex h-9 max-w-[7.5rem] items-center truncate px-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Unit
                      </Link>
                    ) : null
                  }
                />
                {item.householdMembers.length > 0 ? (
                  <ul className="space-y-0.5 border-t border-border pt-1.5 text-xs text-muted-foreground sm:ml-11">
                    {item.householdMembers.map((member) => (
                      <li key={member.id} className="truncate">
                        {member.name} · {member.relationship.replaceAll("_", " ")}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <ListPager
        page={listQuery.data?.page ?? page}
        pageSize={listQuery.data?.limit ?? PAGE_SIZE}
        total={listQuery.data?.total ?? 0}
        disabled={listQuery.isFetching}
        onPage={setPage}
      />
    </div>
  );
}