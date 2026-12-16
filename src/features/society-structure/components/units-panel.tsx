"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState, LoadingSkeleton, QueryError } from "@/components/layout/status-views";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { OptionSearch } from "@/components/ui/option-search";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import {
  ResourceListPage,
  toolbarControlClassName,
} from "@/components/ui/resource-list-page";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { fetchBuildings, fetchUnits } from "../api";
import type { Unit } from "../types";
import { StructureFlowNav } from "./structure-flow-nav";

const PAGE_SIZE = 10;

type UnitsPanelProps = {
  societyId: string;
  canManage: boolean;
};

export function UnitsPanel(props: UnitsPanelProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("directory.loadingUnits")} variant="list" />}
    >
      <UnitsPanelInner {...props} />
    </Suspense>
  );
}

function UnitsPanelInner({ societyId, canManage }: UnitsPanelProps) {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialBuildingId = searchParams.get("buildingId") ?? "";
  const [filterBuildingId, setFilterBuildingId] = useState(initialBuildingId);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [buildingSearch, setBuildingSearch] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const search = debouncedQuery.length > 0 ? debouncedQuery : undefined;

  useEffect(() => {
    const fromUrl = searchParams.get("buildingId") ?? "";
    setFilterBuildingId(fromUrl);
    setPage(1);
  }, [searchParams]);

  const buildingsQuery = useQuery({
    queryKey: ["buildings", societyId, "options", buildingSearch],
    enabled: canManage,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchBuildings(token, societyId, {
        limit: 100,
        ...(buildingSearch.trim() ? { q: buildingSearch.trim() } : {}),
      });
    },
  });

  const unitsQuery = useQuery({
    queryKey: [
      "units",
      societyId,
      filterBuildingId || "all",
      page,
      search ?? "",
    ],
    enabled: canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchUnits(token, societyId, {
        page,
        limit: PAGE_SIZE,
        ...(filterBuildingId ? { buildingId: filterBuildingId } : {}),
        ...(search ? { q: search } : {}),
      });
    },
  });

  const buildingMetaById = useMemo(() => {
    const map = new Map<string, { name: string; code: string }>();
    for (const building of buildingsQuery.data?.items ?? []) {
      map.set(building.id, { name: building.name, code: building.code });
    }
    return map;
  }, [buildingsQuery.data]);

  const buildings = buildingsQuery.data?.items ?? [];
  const units = unitsQuery.data?.items ?? [];
  const getRowId = useCallback((row: Unit) => row.id, []);
  const selection = useResourceSelection(units, getRowId);
  const addHref = filterBuildingId
    ? `/societies/${societyId}/units/new?buildingId=${encodeURIComponent(filterBuildingId)}`
    : `/societies/${societyId}/units/new`;

  function resetToFirstPage() {
    setPage(1);
    selection.clearSelection();
  }

  const columns = useMemo<DataGridColumn<Unit>[]>(
    () => [
      {
        id: "unit",
        header: "Unit",
        mobile: "primary",
        cell: (unit) => {
          const building = buildingMetaById.get(unit.buildingId);
          return (
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                Unit {unit.unitNumber}
              </p>
              <p className="truncate text-xs text-muted-foreground md:hidden">
                {building ? building.code : "—"} · {unit.status}
              </p>
            </div>
          );
        },
      },
      {
        id: "building",
        header: "Building",
        mobile: "detail",
        cell: (unit) => {
          const building = buildingMetaById.get(unit.buildingId);
          return building ? `${building.name} (${building.code})` : "—";
        },
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        hideBelowMd: true,
        cell: (unit) => (
          <span className="text-muted-foreground">{unit.status}</span>
        ),
      },
    ],
    [buildingMetaById],
  );

  if (!canManage) {
    return null;
  }

  const needBuilding =
    (buildingsQuery.data?.total ?? buildings.length) === 0 &&
    !buildingSearch.trim();

  return (
    <div className="space-y-4">
      <StructureFlowNav
        societyId={societyId}
        step="units"
        buildingId={filterBuildingId || undefined}
      />
      <ResourceListPage
        title={t("forms.unitsTitle")}
        search={{
          value: query,
          onChange: (value) => {
            setQuery(value);
            resetToFirstPage();
          },
          placeholder: t("directory.searchUnits"),
          label: t("directory.searchUnits"),
        }}
        filters={
          <>
            <div className="hidden md:contents">
              <OptionSearch
                id="unit-building-search"
                label={t("work.findBuilding")}
                value={buildingSearch}
                onChange={setBuildingSearch}
                total={buildingsQuery.data?.total}
                shown={buildings.length}
              />
            </div>
            <select
              aria-label={t("nav.buildings")}
              value={filterBuildingId}
              onChange={(event) => {
                setFilterBuildingId(event.target.value);
                resetToFirstPage();
              }}
              className={toolbarControlClassName}
            >
              <option value="">{t("directory.allBuildings")}</option>
              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.name} ({building.code})
                </option>
              ))}
            </select>
          </>
        }
        toolbarActions={({ mobileFiltersButton }) => (
          <ResourceCrudActions
            addHref={needBuilding ? undefined : addHref}
            addLabel={t("forms.addUnit")}
            afterAdd={mobileFiltersButton}
            canView={selection.hasSelection}
            canEdit={selection.hasSelection}
            onView={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/units/${selection.selected.id}`,
              );
            }}
            onEdit={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/units/${selection.selected.id}/edit`,
              );
            }}
          />
        )}
        pagination={{
          page: unitsQuery.data?.page ?? page,
          pageSize: unitsQuery.data?.limit ?? PAGE_SIZE,
          total: unitsQuery.data?.total ?? 0,
          disabled: unitsQuery.isFetching,
          onPage: (next) => {
            setPage(next);
            selection.clearSelection();
          },
        }}
      >
        {needBuilding ? (
          <EmptyState
            title={t("work.needBuilding")}
            description={t("structure.unitsNeedBuilding")}
            action={
              <Link
                href={`/societies/${societyId}/buildings/new`}
                className={primaryActionClassName}
              >
                {t("forms.addBuilding")}
              </Link>
            }
          />
        ) : null}
        {!needBuilding ? (
          <DataGrid
            rows={units}
            columns={columns}
            getRowId={getRowId}
            selectedId={selection.selectedId}
            onSelect={selection.setSelected}
            loading={buildingsQuery.isLoading || unitsQuery.isLoading}
            loadingLabel={t("directory.loadingUnits")}
            refreshing={unitsQuery.isFetching && !unitsQuery.isLoading}
            emptyTitle={t("directory.noUnits")}
            emptyAction={
              <Link href={addHref} className={primaryActionClassName}>
                {t("forms.addUnit")}
              </Link>
            }
            error={
              buildingsQuery.isError || unitsQuery.isError ? (
                <QueryError
                  message={(() => {
                    const err = buildingsQuery.error ?? unitsQuery.error;
                    return err instanceof ApiError
                      ? err.message
                      : t("directory.unitsFailed");
                  })()}
                  onRetry={() => {
                    void buildingsQuery.refetch();
                    void unitsQuery.refetch();
                  }}
                  retryLabel={t("common.retry")}
                />
              ) : undefined
            }
          />
        ) : null}
      </ResourceListPage>
    </div>
  );
}