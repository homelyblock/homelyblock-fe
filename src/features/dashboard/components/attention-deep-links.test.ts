import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const root = dirname(fileURLToPath(import.meta.url));
const admin = readFileSync(join(root, "admin-dashboard.tsx"), "utf8");
const resident = readFileSync(join(root, "resident-dashboard.tsx"), "utf8");
const guard = readFileSync(join(root, "guard-dashboard.tsx"), "utf8");
const visitors = readFileSync(
  join(root, "../../visitors/components/visitors-list.tsx"),
  "utf8",
);
const members = readFileSync(
  join(root, "../../society-structure/components/members-panel.tsx"),
  "utf8",
);
const complaints = readFileSync(
  join(root, "../../complaints/components/complaints-overview.tsx"),
  "utf8",
);
const billing = readFileSync(
  join(root, "../../billing/components/billing-overview.tsx"),
  "utf8",
);
const sidebar = readFileSync(
  join(root, "../../../components/layout/society-sidebar.tsx"),
  "utf8",
);
const tabs = readFileSync(
  join(root, "../../../components/layout/society-bottom-tabs.tsx"),
  "utf8",
);

describe("attention deep-link wiring", () => {
  it("routes dashboard attention cards through dashboardAttentionHref", () => {
    assert.match(admin, /dashboardAttentionHref/);
    assert.match(resident, /dashboardAttentionHref/);
    assert.match(admin, /canManage:\s*true/);
    assert.match(resident, /canManage:\s*false/);
  });

  it("syncs list status filters with the status search param", () => {
    assert.match(visitors, /useListStatusParam/);
    assert.match(complaints, /useListStatusParam/);
    assert.match(billing, /useListStatusParam/);
    assert.match(members, /useListStatusParam/);
    assert.match(members, /member-status-filter/);
  });

  it("applies nav attention filters when badge counts are positive", () => {
    assert.match(sidebar, /societyNavAttentionHref/);
    assert.match(tabs, /societyNavAttentionHref/);
    assert.match(sidebar, /canGate/);
    assert.match(tabs, /canGate/);
  });

  it("keeps guard overview on visitor list deep links without community modules", () => {
    assert.match(guard, /visitors\?status=APPROVED/);
    assert.match(guard, /visitors\?status=CHECKED_IN/);
    assert.doesNotMatch(guard, /dashboardAttentionHref/);
  });

  it("omits billing period for OVERDUE lists so deep-links span all periods", () => {
    assert.match(billing, /billingListOmitsPeriod/);
    assert.match(billing, /all-periods/);
    assert.match(billing, /billing\.overdueAllHint/);
    assert.match(billing, /DataGrid/);
    assert.match(billing, /emptyTitle/);
  });
});
