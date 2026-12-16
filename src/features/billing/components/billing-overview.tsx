"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { ApiError } from "@/services/api-client";
import { fetchBillingDashboard, fetchBills } from "../api";
import { formatDate } from "@/lib/format-date";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { formatMoney, formatPeriod } from "../format";
import { billingListOmitsPeriod } from "../list-scope";
import type { Bill, BillStatus } from "../types";
import { BillingFlowNav } from "./billing-flow-nav";

const PAGE_SIZE = 10;
const BILL_STATUSES: BillStatus[] = [
  "DRAFT",
  "PUBLISHED",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "CANCELLED",
];
const RESIDENT_BILL_STATUSES: BillStatus[] = [
  "PUBLISHED",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
];

function validPeriod(year: number, month: number) {
  return (
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= 2100 &&
    month >= 1 &&
    month <= 12
  );
}

function shiftPeriod(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
  };
}

type BillingOverviewProps = {
  societyId: string;
  canManage: boolean;
};

export function BillingOverview(props: BillingOverviewProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("work.loading")} variant="list" />}
    >
      <BillingOverviewInner {...props} />
    </Suspense>
  );
}

function BillingOverviewInner({ societyId, canManage }: BillingOverviewProps) {
  const { t, intl } = useI18n();
  const router = useRouter();
  const now = useMemo(() => new Date(), []);
  const [periodYear, setPeriodYear] = useState(now.getFullYear());
  const [periodMonth, setPeriodMonth] = useState(now.getMonth() + 1);
  const allowedStatuses = canManage ? BILL_STATUSES : RESIDENT_BILL_STATUSES;
  const { status, setStatus } = useListStatusParam(allowedStatuses);
  const [page, setPage] = useState(1);
  const periodOk = validPeriod(periodYear, periodMonth);
  const omitPeriod = billingListOmitsPeriod(status);
  const listReady = omitPeriod || periodOk;
  const getRowId = useCallback((row: Bill) => row.id, []);

  useEffect(() => {
    setPage(1);
  }, [status, omitPeriod, periodYear, periodMonth]);

  const dashboardQuery = useQuery({
    queryKey: ["billing-dashboard", societyId, periodYear, periodMonth],
    enabled: canManage && periodOk && !omitPeriod,
    staleTime: 30_000,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchBillingDashboard(token, societyId, {
        periodYear,
        periodMonth,
      });
    },
  });

  const billsQuery = useQuery({
    queryKey: [
      "maintenance-bills",
      societyId,
      omitPeriod ? "all-periods" : periodYear,
      omitPeriod ? "all-periods" : periodMonth,
      status || "all",
      page,
    ],
    enabled: listReady,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchBills(token, societyId, {
        ...(omitPeriod ? {} : { periodYear, periodMonth }),
        status: status || undefined,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const bills = billsQuery.data?.items ?? [];
  const selection = useResourceSelection(bills, getRowId);

  const outstandingTotal = useMemo(() => {
    const items = billsQuery.data?.items ?? [];
    return items
      .filter(
        (bill) =>
          bill.status !== "DRAFT" &&
          bill.status !== "CANCELLED" &&
          Number(bill.outstandingAmount) > 0,
      )
      .reduce((sum, bill) => sum + Number(bill.outstandingAmount), 0)
      .toFixed(2);
  }, [billsQuery.data?.items]);

  function movePeriod(delta: number) {
    if (omitPeriod) return;
    const next = shiftPeriod(periodYear, periodMonth, delta);
    setPeriodYear(next.year);
    setPeriodMonth(next.month);
    selection.clearSelection();
  }

  const columns = useMemo<DataGridColumn<Bill>[]>(
    () => [
      {
        id: "invoice",
        header: t("billing.colInvoice"),
        mobile: "primary",
        cell: (bill) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {bill.invoiceNumber}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              {bill.buildingCode || bill.unitNumber
                ? `${bill.buildingCode ?? ""}-${bill.unitNumber ?? ""} · `
                : ""}
              {t("billing.colOutstanding")}:{" "}
              {formatMoney(bill.outstandingAmount)}
            </p>
          </div>
        ),
      },
      {
        id: "flat",
        header: t("billing.colFlat"),
        mobile: "detail",
        cell: (bill) =>
          bill.buildingCode || bill.unitNumber
            ? `${bill.buildingCode ?? ""}-${bill.unitNumber ?? ""}`
            : "—",
      },
      ...(omitPeriod
        ? [
            {
              id: "period",
              header: t("billing.colPeriod"),
              mobile: "detail" as const,
              cell: (bill: Bill) =>
                formatPeriod(bill.periodYear, bill.periodMonth),
            },
          ]
        : []),
      {
        id: "due",
        header: t("billing.colDue"),
        mobile: "detail",
        hideBelowMd: true,
        cell: (bill) => (
          <span className="text-muted-foreground">
            {formatDate(bill.dueDate, intl)}
          </span>
        ),
      },
      {
        id: "total",
        header: t("billing.colTotal"),
        mobile: "detail",
        hideBelowMd: true,
        cell: (bill) => (
          <span className="tabular-nums text-foreground">
            {formatMoney(bill.totalAmount)}
          </span>
        ),
      },
      {
        id: "outstanding",
        header: t("billing.colOutstanding"),
        mobile: "detail",
        cell: (bill) => (
          <span
            className={
              Number(bill.outstandingAmount) > 0
                ? "font-semibold tabular-nums text-foreground"
                : "tabular-nums text-muted-foreground"
            }
          >
            {formatMoney(bill.outstandingAmount)}
          </span>
        ),
      },
      {
        id: "status",
        header: t("billing.colStatus"),
        mobile: "detail",
        cell: (bill) => <StatusBadge value={bill.status} />,
      },
    ],
    [intl, omitPeriod, t],
  );

  const metrics = canManage
    ? dashboardQuery.data
      ? [
          {
            label: t("dashboard.billed"),
            value: formatMoney(dashboardQuery.data.totalBilled),
          },
          {
            label: t("dashboard.collected"),
            value: formatMoney(dashboardQuery.data.totalCollected),
          },
          {
            label: t("dashboard.outstanding"),
            value: formatMoney(dashboardQuery.data.totalOutstanding),
          },
          {
            label: t("dashboard.overdue"),
            value: formatMoney(dashboardQuery.data.overdueAmount),
          },
        ]
      : []
    : [
        {
          label: t("billing.yourOutstanding"),
          value: billsQuery.isLoading
            ? "…"
            : formatMoney(outstandingTotal || "0.00"),
        },
      ];

  return (
    <div className="module-stack space-y-4">
      {canManage ? (
        <BillingFlowNav societyId={societyId} step="invoices" />
      ) : null}

      {!omitPeriod ? (
        <section className="surface-card space-y-3 px-3 py-3 sm:px-4 sm:py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {t("billing.periodHeading")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("billing.periodHelp")}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9 w-9 px-0"
                aria-label={t("billing.prevPeriod")}
                onClick={() => movePeriod(-1)}
              >
                <ChevronLeft aria-hidden className="size-4" strokeWidth={2.25} />
              </Button>
              <select
                aria-label={t("billing.colPeriod")}
                value={`${periodYear}-${periodMonth}`}
                onChange={(event) => {
                  const [yearText, monthText] = event.target.value.split("-");
                  const year = Number(yearText);
                  const month = Number(monthText);
                  if (!validPeriod(year, month)) return;
                  setPeriodYear(year);
                  setPeriodMonth(month);
                  selection.clearSelection();
                }}
                className="h-9 min-w-[9.5rem] rounded-lg border border-border/70 bg-background px-2 text-sm font-semibold tabular-nums text-foreground"
              >
                {Array.from({ length: 18 }, (_, index) => {
                  const shifted = shiftPeriod(
                    now.getFullYear(),
                    now.getMonth() + 1,
                    -index,
                  );
                  const value = `${shifted.year}-${shifted.month}`;
                  return (
                    <option key={value} value={value}>
                      {formatPeriod(shifted.year, shifted.month)}
                    </option>
                  );
                })}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9 w-9 px-0"
                aria-label={t("billing.nextPeriod")}
                onClick={() => movePeriod(1)}
              >
                <ChevronRight
                  aria-hidden
                  className="size-4"
                  strokeWidth={2.25}
                />
              </Button>
            </div>
          </div>

          {canManage && dashboardQuery.isLoading ? (
            <p className="text-sm text-muted-foreground" role="status">
              {t("common.loading")}
            </p>
          ) : null}
          {canManage && dashboardQuery.isError ? (
            <QueryError
              message={
                dashboardQuery.error instanceof ApiError
                  ? dashboardQuery.error.message
                  : t("work.loadFailed")
              }
              onRetry={() => void dashboardQuery.refetch()}
              retryLabel={t("common.retry")}
            />
          ) : null}

          {metrics.length > 0 ? (
            <div
              className={
                canManage
                  ? "grid gap-2 sm:grid-cols-2 xl:grid-cols-4"
                  : "grid gap-2"
              }
            >
              {metrics.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-border/60 bg-background/60 px-3 py-2.5"
                >
                  <p className="type-caption text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="mt-1 text-lg font-semibold tracking-tight text-foreground tabular-nums">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {canManage && dashboardQuery.data ? (
            <p className="text-xs text-muted-foreground">
              {t("billing.invoiceCounts", {
                paid: dashboardQuery.data.paidInvoiceCount,
                partial: dashboardQuery.data.partiallyPaidInvoiceCount,
                unpaid: dashboardQuery.data.unpaidInvoiceCount,
              })}
            </p>
          ) : null}
        </section>
      ) : (
        <p
          className="rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5 text-sm text-muted-foreground"
          role="status"
        >
          {t("billing.overdueAllHint")}
        </p>
      )}

      <ResourceListPage
        title={
          canManage ? t("work.billingTitle") : t("work.billsMine")
        }
        description={
          canManage
            ? t("billing.listHelpAdmin")
            : t("work.billingResidentHelp")
        }
        filters={
          <select
            aria-label={t("work.statusLabel")}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as BillStatus | "");
              selection.clearSelection();
            }}
            className={toolbarControlClassName}
          >
            <option value="">{t("work.all")}</option>
            {allowedStatuses.map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </select>
        }
        toolbarActions={({ mobileFiltersButton }) => (
          <ResourceCrudActions
            addHref={
              canManage
                ? `/societies/${societyId}/billing/generate`
                : undefined
            }
            addLabel={t("work.generateBills")}
            afterAdd={mobileFiltersButton}
            canView={selection.hasSelection}
            onView={
              selection.hasSelection
                ? () => {
                    if (!selection.selected) return;
                    router.push(
                      `/societies/${societyId}/billing/bills/${selection.selected.id}`,
                    );
                  }
                : undefined
            }
          />
        )}
        pagination={{
          page: billsQuery.data?.page ?? page,
          pageSize: billsQuery.data?.limit ?? PAGE_SIZE,
          total: billsQuery.data?.total ?? 0,
          disabled: billsQuery.isFetching || !listReady,
          onPage: (next) => {
            setPage(next);
            selection.clearSelection();
          },
        }}
      >
        <DataGrid
          rows={listReady ? bills : []}
          columns={columns}
          getRowId={getRowId}
          selectedId={selection.selectedId}
          onSelect={selection.setSelected}
          loading={listReady && billsQuery.isLoading}
          loadingLabel={t("work.loading")}
          refreshing={billsQuery.isFetching && !billsQuery.isLoading}
          emptyTitle={
            omitPeriod
              ? t("billing.emptyOverdue")
              : t("billing.emptyPeriod")
          }
          emptyDescription={
            omitPeriod
              ? t("billing.emptyOverdueHint")
              : canManage
                ? t("billing.emptyPeriodHintAdmin")
                : t("billing.emptyPeriodHintResident")
          }
          emptyAction={
            canManage && !omitPeriod ? (
              <Link
                href={`/societies/${societyId}/billing/generate`}
                className={primaryActionClassName}
              >
                {t("work.generateBills")}
              </Link>
            ) : undefined
          }
          error={
            billsQuery.isError ? (
              <QueryError
                message={
                  billsQuery.error instanceof ApiError
                    ? billsQuery.error.message
                    : t("work.loadFailed")
                }
                onRetry={() => void billsQuery.refetch()}
                retryLabel={t("common.retry")}
              />
            ) : undefined
          }
        />
      </ResourceListPage>
    </div>
  );
}
