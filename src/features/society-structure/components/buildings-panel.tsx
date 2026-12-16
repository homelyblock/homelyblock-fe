"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { QueryError } from "@/components/layout/status-views";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { fetchBuildings } from "../api";
import type { Building } from "../types";
import { StructureFlowNav } from "./structure-flow-nav";

const PAGE_SIZE = 10;

type BuildingsPanelProps = {
  societyId: string;
  canManage: boolean;
};

export function BuildingsPanel({ societyId, canManage }: BuildingsPanelProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const search = debouncedQuery.length > 0 ? debouncedQuery : undefined;

  const listQuery = useQuery({
    queryKey: ["buildings", societyId, page, search ?? ""],
    enabled: canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchBuildings(token, societyId, {
        page,
        limit: PAGE_SIZE,
        ...(search ? { q: search } : {}),
      });
    },
  });

  const buildings = listQuery.data?.items ?? [];
  const getRowId = useCallback((row: Building) => row.id, []);
  const selection = useResourceSelection(buildings, getRowId);
  const addHref = `/societies/${societyId}/buildings/new`;

  function resetToFirstPage() {
    setPage(1);
    selection.clearSelection();
  }

  const columns = useMemo<DataGridColumn<Building>[]>(
    () => [
      {
        id: "name",
        header: "Building",
        mobile: "primary",
        cell: (building) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {building.name}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {t("forms.codeValue", { code: building.code })}
            </p>
          </div>
        ),
      },
      {
        id: "code",
        header: "Code",
        mobile: "detail",
        hideBelowMd: true,
        cell: (building) => (
          <span className="text-muted-foreground">{building.code}</span>
        ),
      },
    ],
    [t],
  );

  if (!canManage) {
    return null;
  }

  return (
    <div className="space-y-4">
      <StructureFlowNav societyId={societyId} step="buildings" />
      {selection.selected ? (
        <p className="text-sm">
          <Link
            href={`/societies/${societyId}/units?buildingId=${selection.selected.id}`}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {t("structure.viewFlats")}
          </Link>
        </p>
      ) : null}
      <ResourceListPage
        title={t("forms.buildingsTitle")}
        search={{
          value: query,
          onChange: (value) => {
            setQuery(value);
            resetToFirstPage();
          },
          placeholder: t("directory.searchBuildings"),
          label: t("directory.searchBuildings"),
        }}
        toolbarActions={() => (
          <ResourceCrudActions
            addHref={addHref}
            addLabel={t("forms.addBuilding")}
            canView={selection.hasSelection}
            canEdit={selection.hasSelection}
            onView={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/buildings/${selection.selected.id}`,
              );
            }}
            onEdit={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/buildings/${selection.selected.id}/edit`,
              );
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
          rows={buildings}
          columns={columns}
          getRowId={getRowId}
          selectedId={selection.selectedId}
          onSelect={selection.setSelected}
          loading={listQuery.isLoading}
          loadingLabel={t("forms.loadingBuildings")}
          refreshing={listQuery.isFetching && !listQuery.isLoading}
          emptyTitle={t("forms.noBuildings")}
          emptyDescription={t("structure.buildingsEmptyHint")}
          emptyAction={
            <Link href={addHref} className={primaryActionClassName}>
              {t("forms.addBuilding")}
            </Link>
          }
          error={
            listQuery.isError ? (
              <QueryError
                message={
                  listQuery.error instanceof ApiError
                    ? listQuery.error.message
                    : t("forms.buildingsFailed")
                }
                onRetry={() => void listQuery.refetch()}
                retryLabel={t("common.retry")}
              />
            ) : undefined
          }
        />
      </ResourceListPage>
    </div>
  );
}