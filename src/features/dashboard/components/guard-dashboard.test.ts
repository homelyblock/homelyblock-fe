import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const root = dirname(fileURLToPath(import.meta.url));
const guard = readFileSync(join(root, "guard-dashboard.tsx"), "utf8");
const society = readFileSync(join(root, "society-dashboard.tsx"), "utf8");
const page = readFileSync(
  join(root, "../../../app/societies/[societyId]/page.tsx"),
  "utf8",
);
const list = readFileSync(
  join(root, "../../visitors/components/visitors-list.tsx"),
  "utf8",
);
const detail = readFileSync(
  join(root, "../../visitors/components/visitor-detail.tsx"),
  "utf8",
);
const walkIn = readFileSync(
  join(root, "../../visitors/components/walk-in-visitor-form.tsx"),
  "utf8",
);

describe("security guard overview", () => {
  it("routes active guards to GuardDashboardPanel", () => {
    assert.match(page, /mode = "guard"/);
    assert.match(page, /isSecurityGuardInSociety/);
    assert.match(society, /GuardDashboardPanel/);
    assert.match(society, /mode === "guard"/);
  });

  it("loads gate lists from existing visitor APIs without admin/resident dashboards", () => {
    assert.match(guard, /fetchVisitors/);
    assert.match(guard, /status:\s*"APPROVED"/);
    assert.match(guard, /status:\s*"CHECKED_IN"/);
    assert.match(guard, /GUARD_ACTION_LINKS/);
    assert.match(guard, /LoadingSkeleton/);
    assert.match(guard, /EmptyState/);
    assert.match(guard, /QueryError/);
    assert.doesNotMatch(guard, /fetchAdminDashboard|fetchResidentDashboard/);
    assert.doesNotMatch(guard, /outstandingBalance|formatMoney|billing/);
    assert.doesNotMatch(guard, /members|household|notices|complaints/);
  });

  it("keeps walk-in registration on the existing form", () => {
    assert.match(walkIn, /createWalkInVisitor/);
    assert.match(walkIn, /fetchUnits/);
    assert.match(list, /visitors\/walk-in/);
    assert.match(list, /work\.visitorsGuard/);
    assert.match(list, /registerWalkIn/);
  });

  it("gates detail actions through visitorActionVisibility without approve for gate-only", () => {
    assert.match(detail, /visitorActionVisibility/);
    assert.match(detail, /actions\.checkIn/);
    assert.match(detail, /actions\.checkOut/);
    assert.match(detail, /canDecide/);
    assert.match(detail, /detail\.approve/);
    assert.match(detail, /detail\.visitorActionFailed/);
  });
});
