"use client";

import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { QueryError } from "@/components/layout/status-views";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { userInitials } from "@/lib/user-initials";
import { ApiError } from "@/services/api-client";
import { fetchSocietyHouseholds } from "../api";
import type { HouseholdOccupancy } from "../types";

const PAGE_SIZE = 10;

type ResidentsDirectoryProps = {
  societyId: string;
};

export function ResidentsDirectory({ societyId }: ResidentsDirectoryProps) {
  const router = useRouter();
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
  const getRowId = useCallback((row: HouseholdOccupancy) => row.membershipId, []);
  const selection = useResourceSelection(items, getRowId);

  function resetToFirstPage() {
    setPage(1);
    selection.clearSelection();
  }

  const columns = useMemo<DataGridColumn<HouseholdOccupancy>[]>(
    () => [
      {
        id: "name",
        header: "Resident",
        mobile: "primary",
        cell: (item) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--primary)_16%,transparent)] text-[11px] font-semibold tracking-wide text-foreground md:inline-flex"
              aria-hidden
            >
              {userInitials(item.displayName)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                {item.displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground md:hidden">
                {item.buildingName && item.primaryUnitNumber
                  ? `${item.buildingName} ${item.primaryUnitNumber}`
                  : "No primary unit"}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "role",
        header: "Role",
        mobile: "detail",
        cell: (item) => (
          <span className="text-muted-foreground">
            {item.role.replaceAll("_", " ")}
          </span>
        ),
      },
      {
        id: "unit",
        header: "Unit",
        mobile: "detail",
        hideBelowMd: true,
        cell: (item) =>
          item.buildingName && item.primaryUnitNumber
            ? `${item.buildingName} ${item.primaryUnitNumber}`
            : "—",
      },
      {
        id: "household",
        header: "Household",
        mobile: "detail",
        hideBelowMd: true,
        cell: (item) => (
          <span className="text-muted-foreground">
            {item.activeHouseholdCount} member
            {item.householdMembers.length > 0 ? (
              <span className="hidden lg:inline">
                {" "}
                · {item.householdMembers.map((m) => m.name).join(", ")}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (item) => (
          <span className="text-muted-foreground">{item.status}</span>
        ),
      },
    ],
    [],
  );

  const canViewUnit = Boolean(selection.selected?.primaryUnitId);

  return (
    <ResourceListPage
      title="Resident directory"
      description="Society-scoped occupancy and household members. Not a platform-wide user directory."
      search={{
        value: query,
        onChange: (value) => {
          setQuery(value);
          resetToFirstPage();
        },
        placeholder: "Search by name or email",
        label: "Search residents",
      }}
      toolbarActions={() => (
        <ResourceCrudActions
          canView={canViewUnit}
          onView={() => {
            const unitId = selection.selected?.primaryUnitId;
            if (!unitId) return;
            router.push(`/societies/${societyId}/residents/units/${unitId}`);
          }}
        />
      )}
      pagination={{
        page: listQuery.data?.page ?? page,
        pageSize: listQuery.data?.limit ?? PAGE_SIZE,
        total: listQuery.data?.total ?? 0,
        disabled: listQuery.isFetching,
        onPage: (next) => {
          setPage(next);
          selection.clearSelection();
        },
      }}
    >
      <DataGrid
        rows={items}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        loading={listQuery.isLoading}
        loadingLabel="Loading residents…"
        refreshing={listQuery.isFetching && !listQuery.isLoading}
        emptyTitle={
          search ? "No residents match this search." : "No residents yet."
        }
        error={
          listQuery.isError ? (
            <QueryError
              message={
                listQuery.error instanceof ApiError
                  ? listQuery.error.message
                  : "Unable to load residents."
              }
              onRetry={() => void listQuery.refetch()}
              retryLabel="Retry"
            />
          ) : undefined
        }
      />
    </ResourceListPage>
  );
}