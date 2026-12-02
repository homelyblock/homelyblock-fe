import type { BillStatus } from "./types";

/**
 * Bill list period scope for the billing overview.
 *
 * `OVERDUE` matches society attention (society-wide overdue with no period)
 * and the list API already treats periodYear/periodMonth as optional, so the
 * overdue queue can span all periods without new query parameters.
 *
 * Every other status (and "all") stays period-scoped, matching prior UI.
 */
export function billingListOmitsPeriod(status: BillStatus | ""): boolean {
  return status === "OVERDUE";
}
