"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { LoadingSkeleton, QueryError } from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import {
  ResourceListPage,
  toolbarControlClassName,
} from "@/components/ui/resource-list-page";
import { formatStatus } from "@/components/ui/status-tone";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchVisitors } from "../api";
import type { Visitor, VisitorStatus } from "../types";

const PAGE_SIZE = 10;
const STATUSES: VisitorStatus[] = [
  "PENDING",
  "APPROVED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
];

type VisitorsListProps = {
  societyId: string;
  canManage: boolean;
  /** Gate walk-in / society-wide ops. Defaults to canManage. */
  canGate?: boolean;
};

export function VisitorsList(props: VisitorsListProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("work.loading")} variant="list" />}
    >
      <VisitorsListInner {...props} />
    </Suspense>
  );
}

function VisitorsListInner({
  societyId,
  canManage,
  canGate = canManage,
}: VisitorsListProps) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const { status, setStatus } = useListStatusParam(STATUSES);
  const [page, setPage] = useState(1);
  const gateOps = canGate || canManage;
  const getRowId = useCallback((row: Visitor) => row.id, []);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const query = useQuery({
    queryKey: ["visitors", societyId, status || "all", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchVisitors(token, societyId, {
        status: status || undefined,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const visitors = query.data?.items ?? [];
  const selection = useResourceSelection(visitors, getRowId);
  const pendingTotal = status === "PENDING" ? (query.data?.total ?? 0) : 0;
  const guardOnly = canGate && !canManage;
  const registerHref = gateOps
    ? `/societies/${societyId}/visitors/walk-in`
    : `/societies/${societyId}/visitors/expected`;
  const registerLabel = gateOps
    ? t("work.registerWalkIn")
    : t("work.registerVisitor");
  const listDescription = guardOnly
    ? t("work.visitorsGuard")
    : gateOps
      ? t("work.visitorsAdmin")
      : t("work.visitorsResident");
  const emptyHint = status
    ? t("work.noVisitorsFilterHint")
    : guardOnly
      ? t("work.noVisitorsGuardHint")
      : gateOps
        ? t("work.noVisitorsAdminHint")
        : t("work.noVisitorsResidentHint");

  const columns = useMemo<DataGridColumn<Visitor>[]>(
    () => [
      {
        id: "name",
        header: "Visitor",
        mobile: "primary",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {row.visitorName}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {row.unitNumber
                ? `${row.buildingCode ? `${row.buildingCode} · ` : ""}${row.unitNumber}`
                : formatStatus(row.entryType)}
            </p>
          </div>
        ),
      },
      {
        id: "unit",
        header: "Unit",
        mobile: "detail",
        cell: (row) =>
          row.unitNumber
            ? `${row.buildingCode ? `${row.buildingCode} · ` : ""}${row.unitNumber}`
            : "—",
      },
      {
        id: "purpose",
        header: "Purpose",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => (
          <span className="truncate capitalize text-muted-foreground">
            {formatStatus(row.entryType)} · {row.purpose}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge value={row.status} />
            {row.status === "PENDING" ? (
              <span className="attention-chip text-[11px]">
                {guardOnly
                  ? t("work.awaitingResidentChip")
                  : t("work.needsApproval")}
              </span>
            ) : null}
            {row.status === "APPROVED" && gateOps ? (
              <span className="attention-chip text-[11px]">
                {t("dashboard.awaitingArrivalChip")}
              </span>
            ) : null}
            {row.status === "CHECKED_IN" && gateOps ? (
              <span className="attention-chip text-[11px]">
                {t("dashboard.checkOutAction")}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        id: "expected",
        header: "Expected",
        mobile: "detail",
        hideBelowMd: true,
        cell: (row) => (
          <span className="text-muted-foreground">
            {formatDateTime(row.expectedAt, intl)}
          </span>
        ),
      },
    ],
    [gateOps, guardOnly, intl, t],
  );

  return (
    <ResourceListPage
      title={t("work.visitorsTitle")}
      description={listDescription}
      filters={
        <select
          aria-label={t("work.statusLabel")}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as VisitorStatus | "");
            selection.clearSelection();
          }}
          className={toolbarControlClassName}
        >
          <option value="">{t("work.all")}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
      }
      toolbarActions={({ mobileFiltersButton }) => (
        <ResourceCrudActions
          addHref={registerHref}
          addLabel={registerLabel}
          afterAdd={mobileFiltersButton}
          canView={selection.hasSelection}
          onView={() => {
            if (!selection.selected) return;
            router.push(
              `/societies/${societyId}/visitors/${selection.selected.id}`,
            );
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
      {pendingTotal > 0 && !guardOnly ? (
        <p className="text-sm font-medium text-warning">
          {t("work.awaitingApproval", { count: pendingTotal })}
        </p>
      ) : null}
      {pendingTotal > 0 && guardOnly ? (
        <p className="text-sm font-medium text-muted-foreground">
          {t("work.awaitingResidentApproval", { count: pendingTotal })}
        </p>
      ) : null}

      <DataGrid
        rows={visitors}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        mobileCallHref={(row) =>
          row.visitorPhone ? `tel:${row.visitorPhone}` : undefined
        }
        loading={query.isLoading}
        loadingLabel={t("work.loading")}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle={
          status ? t("work.noVisitorsFilter") : t("work.noVisitorsEmpty")
        }
        emptyDescription={emptyHint}
        emptyAction={
          <Link href={registerHref} className={primaryActionClassName}>
            {registerLabel}
          </Link>
        }
        error={
          query.isError ? (
            <QueryError
              message={
                query.error instanceof ApiError
                  ? query.error.message
                  : t("work.loadFailed")
              }
              onRetry={() => void query.refetch()}
              retryLabel={t("common.retry")}
            />
          ) : undefined
        }
      />
    </ResourceListPage>
  );
}
