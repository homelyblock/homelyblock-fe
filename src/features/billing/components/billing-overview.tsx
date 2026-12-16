"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import {
  filterControlClassName,
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/ui/control";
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
    enabled: canManage && periodOk,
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

  const invoiceSubtitle = omitPeriod
    ? "Overdue · all periods"
    : periodOk
      ? formatPeriod(periodYear, periodMonth)
      : "";

  const columns = useMemo<DataGridColumn<Bill>[]>(
    () => [
      {
        id: "invoice",
        header: "Invoice",
        mobile: "primary",
        cell: (bill) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {bill.invoiceNumber}
              {bill.buildingCode || bill.unitNumber
                ? ` · ${bill.buildingCode ?? ""}-${bill.unitNumber ?? ""}`
                : ""}
            </p>
            <p className="truncate text-xs text-muted-foreground md:hidden">
              <StatusBadge value={bill.status} /> · Due{" "}
              {formatDate(bill.dueDate, intl)}
            </p>
          </div>
        ),
      },
      ...(omitPeriod
        ? [
            {
              id: "period",
              header: "Period",
              mobile: "detail" as const,
              cell: (bill: Bill) =>
                formatPeriod(bill.periodYear, bill.periodMonth),
            },
          ]
        : []),
      {
        id: "due",
        header: "Due",
        mobile: "detail",
        hideBelowMd: true,
        cell: (bill) => formatDate(bill.dueDate, intl),
      },
      {
        id: "total",
        header: "Total",
        mobile: "detail",
        cell: (bill) => (
          <span className="tabular-nums text-foreground">
            {formatMoney(bill.totalAmount)}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (bill) => <StatusBadge value={bill.status} />,
      },
    ],
    [intl, omitPeriod],
  );

  return (
    <div className="module-stack">
      <PageHeader
        title={canManage ? t("work.billingTitle") : t("work.billsMine")}
        description={
          canManage ? t("work.billingAdminHelp") : t("work.billingResidentHelp")
        }
        actions={
          canManage ? (
            <>
              <Link
                href={`/societies/${societyId}/billing/config`}
                className={secondaryActionClassName}
              >
                Configuration
              </Link>
              <Link
                href={`/societies/${societyId}/billing/generate`}
                className={primaryActionClassName}
              >
                Generate bills
              </Link>
            </>
          ) : undefined
        }
      />

      {canManage ? (
        <section aria-label="Billing dashboard" className="space-y-3">
          {dashboardQuery.isLoading ? (
            <LoadingSkeleton label={t("work.loading")} variant="list" />
          ) : null}
          {dashboardQuery.isError ? (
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
          {dashboardQuery.data ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Total billed", dashboardQuery.data.totalBilled],
                ["Total collected", dashboardQuery.data.totalCollected],
                ["Outstanding", dashboardQuery.data.totalOutstanding],
                ["Overdue", dashboardQuery.data.overdueAmount],
              ].map(([label, value]) => (
                <div key={label} className="metric-tile">
                  <p className="type-caption text-muted-foreground">{label}</p>
                  <p className="type-metric mt-1 text-foreground">
                    {formatMoney(value)}
                  </p>
                </div>
              ))}
              <div className="metric-tile sm:col-span-2">
                <p className="type-caption text-muted-foreground">
                  Invoice counts
                </p>
                <p className="mt-1 text-sm text-foreground">
                  Paid {dashboardQuery.data.paidInvoiceCount} · Partially paid{" "}
                  {dashboardQuery.data.partiallyPaidInvoiceCount} · Unpaid{" "}
                  {dashboardQuery.data.unpaidInvoiceCount}
                </p>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <div className="metric-tile">
          <p className="type-caption text-muted-foreground">
            Outstanding dues
            {(billsQuery.data?.total ?? 0) > (billsQuery.data?.items.length ?? 0)
              ? " on this page"
              : ""}
          </p>
          <p className="type-metric mt-1 text-foreground">
            {billsQuery.isLoading
              ? "…"
              : formatMoney(outstandingTotal || "0.00")}
          </p>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-end gap-3 md:hidden">
          <div className="space-y-1.5">
            <label
              htmlFor="billing-period-year-mobile"
              className="block text-sm font-medium text-foreground"
            >
              Year
            </label>
            <input
              id="billing-period-year-mobile"
              type="number"
              min={2000}
              max={2100}
              value={periodYear}
              disabled={omitPeriod}
              onChange={(event) => {
                const next =
                  event.target.value === "" ? 0 : Number(event.target.value);
                setPeriodYear(Number.isFinite(next) ? next : 0);
              }}
              className={`${filterControlClassName} w-28`}
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="billing-period-month-mobile"
              className="block text-sm font-medium text-foreground"
            >
              Month
            </label>
            <select
              id="billing-period-month-mobile"
              value={periodMonth}
              disabled={omitPeriod}
              onChange={(event) => setPeriodMonth(Number(event.target.value))}
              className={filterControlClassName}
            >
              {Array.from({ length: 12 }, (_, index) => index + 1).map(
                (month) => (
                  <option key={month} value={month}>
                    {new Date(Date.UTC(2000, month - 1, 1)).toLocaleString(
                      "en-IN",
                      { month: "long", timeZone: "UTC" },
                    )}
                  </option>
                ),
              )}
            </select>
          </div>
        </div>

        {omitPeriod ? (
          <p className="text-sm text-muted-foreground" role="status">
            Showing overdue invoices across all billing periods. Clear the
            status filter to return to a single period.
          </p>
        ) : null}
        {!omitPeriod && !periodOk ? (
          <p className="text-sm text-muted-foreground">
            Enter a year from 2000 to 2100 to load invoices.
          </p>
        ) : null}

        <ResourceListPage
          embedded
          title={`Invoices${invoiceSubtitle ? ` · ${invoiceSubtitle}` : ""}`}
          filters={
            <>
              <input
                id="billing-period-year"
                type="number"
                min={2000}
                max={2100}
                value={periodYear}
                disabled={omitPeriod}
                aria-label="Year"
                onChange={(event) => {
                  const next =
                    event.target.value === "" ? 0 : Number(event.target.value);
                  setPeriodYear(Number.isFinite(next) ? next : 0);
                  selection.clearSelection();
                }}
                className={`${toolbarControlClassName} hidden w-24 md:block`}
              />
              <select
                id="billing-period-month"
                value={periodMonth}
                disabled={omitPeriod}
                aria-label="Month"
                onChange={(event) => {
                  setPeriodMonth(Number(event.target.value));
                  selection.clearSelection();
                }}
                className={`${toolbarControlClassName} hidden md:block`}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map(
                  (month) => (
                    <option key={month} value={month}>
                      {new Date(Date.UTC(2000, month - 1, 1)).toLocaleString(
                        "en-IN",
                        { month: "long", timeZone: "UTC" },
                      )}
                    </option>
                  ),
                )}
              </select>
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
            </>
          }
          toolbarActions={({ mobileFiltersButton }) => (
            <ResourceCrudActions
              afterAdd={mobileFiltersButton}
              canView={selection.hasSelection}
              onView={() => {
                if (!selection.selected) return;
                router.push(
                  `/societies/${societyId}/billing/bills/${selection.selected.id}`,
                );
              }}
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
                ? "No overdue invoices"
                : "No invoices for this period"
            }
            emptyDescription={
              omitPeriod
                ? "Clear the status filter to browse a billing period."
                : canManage
                  ? "Generate bills for this period or choose another month."
                  : "Choose another month or check back later."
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
    </div>
  );
}