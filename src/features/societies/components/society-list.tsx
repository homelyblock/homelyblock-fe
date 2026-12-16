"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { QueryError } from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { fetchSocieties } from "../api";
import type { SocietyListItem } from "../types";

const PAGE_SIZE = 10;

export function SocietyList({ isPlatformOwner }: { isPlatformOwner: boolean }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["societies", { page, limit: PAGE_SIZE }],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchSocieties(token, page, PAGE_SIZE);
    },
  });

  const items = query.data?.items ?? [];
  const getRowId = useCallback((row: SocietyListItem) => row.id, []);
  const selection = useResourceSelection(items, getRowId);

  const columns = useMemo<DataGridColumn<SocietyListItem>[]>(
    () => [
      {
        id: "name",
        header: "Society",
        mobile: "primary",
        cell: (society) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {society.name}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {[society.city, society.state].filter(Boolean).join(", ") ||
                "Location not set"}
            </p>
          </div>
        ),
      },
      {
        id: "location",
        header: "Location",
        mobile: "detail",
        hideBelowMd: true,
        cell: (society) =>
          [society.city, society.state].filter(Boolean).join(", ") ||
          "Location not set",
      },
      {
        id: "badges",
        header: "Status",
        mobile: "detail",
        cell: (society) => (
          <div className="flex flex-wrap items-center gap-1.5">
            {society.membershipRole ? (
              <StatusBadge value={society.membershipRole} />
            ) : null}
            <StatusBadge value={society.status} />
          </div>
        ),
      },
    ],
    [],
  );

  const summary =
    query.data && !query.isLoading ? (
      <p className="text-sm text-muted-foreground">
        {query.data.total} · {query.data.activeCount} active ·{" "}
        {query.data.archivedCount} archived
      </p>
    ) : null;

  return (
    <ResourceListPage
      embedded
      toolbarActions={() => (
        <ResourceCrudActions
          addHref={isPlatformOwner ? "/societies/new" : undefined}
          addLabel="Create society"
          canView={selection.hasSelection}
          onView={() => {
            if (!selection.selected) return;
            router.push(`/societies/${selection.selected.id}`);
          }}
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
      {summary}
      <DataGrid
        rows={items}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        loading={query.isLoading}
        loadingLabel="Loading societies"
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle={
          isPlatformOwner ? "No societies yet" : "No society assigned"
        }
        emptyDescription={
          isPlatformOwner
            ? "Create a society and assign its first administrator to begin."
            : "An administrator needs to add you to a society before records appear here."
        }
        emptyAction={
          isPlatformOwner ? (
            <Link href="/societies/new" className={primaryActionClassName}>
              Create society
            </Link>
          ) : undefined
        }
        error={
          query.isError ? (
            <QueryError
              message={
                query.error instanceof ApiError
                  ? query.error.message
                  : "Unable to load societies."
              }
              onRetry={() => void query.refetch()}
              retryLabel="Retry"
            />
          ) : undefined
        }
      />
    </ResourceListPage>
  );
}