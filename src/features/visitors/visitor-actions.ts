import type { VisitorEntryType, VisitorStatus } from "./types";

export type VisitorActionVisibilityInput = {
  status: VisitorStatus;
  entryType: VisitorEntryType;
  gateOps: boolean;
  /** Society admin / platform owner society-wide cancel override. */
  canManage: boolean;
  residentUnitId: string | null;
  unitId: string;
  currentUserId: string;
  createdByUserId: string;
};

/**
 * UI gates for visitor detail actions.
 * Approve/reject stay resident-unit only (never gate-role alone).
 * Check-in/out require gate ops.
 * Cancel: admin society-wide; guard own walk-in only; else creator.
 */
export function visitorActionVisibility(input: VisitorActionVisibilityInput) {
  const {
    status,
    entryType,
    gateOps,
    canManage,
    residentUnitId,
    unitId,
    currentUserId,
    createdByUserId,
  } = input;

  const cancellable =
    status === "PENDING" || status === "APPROVED";
  const ownWalkIn =
    entryType === "WALK_IN" && createdByUserId === currentUserId;
  const cancel =
    cancellable &&
    (canManage ||
      (gateOps && !canManage && ownWalkIn) ||
      (!gateOps && createdByUserId === currentUserId));

  return {
    approveReject:
      status === "PENDING" &&
      residentUnitId !== null &&
      unitId === residentUnitId,
    checkIn: gateOps && status === "APPROVED",
    checkOut: gateOps && status === "CHECKED_IN",
    cancel,
  };
}
