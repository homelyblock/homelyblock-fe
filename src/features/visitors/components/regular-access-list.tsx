"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { QueryError } from "@/components/layout/status-views";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName, secondaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { formatStatus } from "@/components/ui/status-tone";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { formatDateTime } from "@/lib/format-date";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { checkInRegularAccess, fetchRegularAccesses } from "../api";
import type { RegularVisitorAccess } from "../types";

const PAGE_SIZE = 10;

type Props = {
  societyId: string;
  canManage: boolean;
  canGate: boolean;
  /** Residents need a primary flat to create regular access. */
  hasPrimaryUnit?: boolean;
};

export function RegularAccessList({
  societyId,
  canManage,
  canGate,
  hasPrimaryUnit = false,
}: Props) {
  const { intl } = useI18n();
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ["regular-access", societyId, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchRegularAccesses(token, societyId, {
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const items = listQuery.data?.items ?? [];
  const getRowId = useCallback((row: RegularVisitorAccess) => row.id, []);
  const selection = useResourceSelection(items, getRowId);

  // Admins always; residents only with a primary flat; guards never create.
  const canAdd = canManage || (!canGate && hasPrimaryUnit);
  const addHref = canAdd
    ? `/societies/${societyId}/visitors/regular/new`
    : undefined;

  const columns = useMemo<DataGridColumn<RegularVisitorAccess>[]>(
    () => [
      {
        id: "staff",
        header: "Staff",
        mobile: "primary",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {row.serviceProviderName ?? "Staff"}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {row.buildingCode}-{row.unitNumber} · {formatStatus(row.status)}
            </p>
          </div>
        ),
      },
      {
        id: "unit",
        header: "Unit",
        mobile: "detail",
        cell: (row) => `${row.buildingCode ?? ""}-${row.unitNumber ?? ""}`,
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (row) => (
          <span className="text-muted-foreground">{formatStatus(row.status)}</span>
        ),
      },
      {
        id: "valid",
        header: "Valid until",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => (
          <span className="text-muted-foreground">
            {formatDateTime(row.validTo, intl)}
          </span>
        ),
      },
    ],
    [intl],
  );

  function checkIn(accessId: string) {
    setActionError(null);
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        const visit = await checkInRegularAccess(token, accessId);
        router.push(`/societies/${societyId}/visitors/${visit.id}`);
      } catch (err) {
        setActionError(
          err instanceof ApiError ? err.message : "Check-in failed",
        );
      }
    });
  }

  return (
    <ResourceListPage
      title="Regular visitors"
      description="Approved household staff access with schedules and validity. Repeated visits never create permanent access by themselves."
      toolbarActions={({ mobileFiltersButton }) => (
        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href={`/societies/${societyId}/visitors`}
            className={`${secondaryActionClassName} hidden h-9 min-h-9 items-center md:inline-flex`}
          >
            All visitors
          </Link>
          <ResourceCrudActions
            addHref={addHref}
            addLabel="New regular access"
            afterAdd={mobileFiltersButton}
            canView={selection.hasSelection}
            pending={pending}
            onView={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/visitors/regular/${selection.selected.id}`,
              );
            }}
          />
        </div>
      )}
      pagination={{
        page: listQuery.data?.page ?? page,
        pageSize: listQuery.data?.limit ?? PAGE_SIZE,
        total: listQuery.data?.total ?? 0,
        disabled: listQuery.isFetching || pending,
        onPage: (next) => {
          setPage(next);
          selection.clearSelection();
        },
      }}
    >
      {actionError ? (
        <p className="text-sm text-destructive" role="alert">
          {actionError}
        </p>
      ) : null}
      <DataGrid
        rows={items}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        mobileCallHref={(row) =>
          row.serviceProviderPhone
            ? `tel:${row.serviceProviderPhone}`
            : undefined
        }
        rowActions={(row) =>
          canGate && row.status === "APPROVED"
            ? [
                {
                  key: "check-in",
                  label: pending ? "Checking in…" : "Check in",
                  primary: true,
                  disabled: pending,
                  onClick: () => checkIn(row.id),
                },
              ]
            : []
        }
        loading={listQuery.isLoading}
        loadingLabel="Loading grants…"
        refreshing={listQuery.isFetching && !listQuery.isLoading}
        emptyTitle="No regular access grants yet."
        emptyAction={
          addHref ? (
            <Link href={addHref} className={primaryActionClassName}>
              New regular access
            </Link>
          ) : undefined
        }
        error={
          listQuery.isError ? (
            <QueryError
              message={
                listQuery.error instanceof ApiError
                  ? listQuery.error.message
                  : "Unable to load grants"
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