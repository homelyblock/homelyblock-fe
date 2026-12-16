import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const dir = dirname(fileURLToPath(import.meta.url));
const collapsible = readFileSync(join(dir, "mobile-collapsible.tsx"), "utf8");
const resident = readFileSync(join(dir, "resident-dashboard.tsx"), "utf8");
const admin = readFileSync(join(dir, "admin-dashboard.tsx"), "utf8");

describe("compact mobile dashboards", () => {
  it("collapses secondary content on phones and expands on md+", () => {
    assert.match(collapsible, /md:hidden/);
    assert.match(collapsible, /md:contents/);
    assert.match(collapsible, /<details/);
    assert.match(collapsible, /min-h-11/);
  });

  it("keeps resident attention and bills above the fold and drops duplicate household blocks", () => {
    assert.match(resident, /dashboard\.attention/);
    assert.match(resident, /dashboard\.maintenance/);
    assert.match(resident, /ResidentCharts/);
    assert.match(resident, /MobileCollapsible/);
    assert.match(resident, /dashboard\.moreAtHome/);
    assert.equal(resident.includes("fetchOwnHousehold"), false);
    assert.equal(resident.includes("dashboard.myHome"), false);
    assert.match(resident, /\.filter\(\(item\) => item\.show\)/);
  });

  it("keeps admin attention and live feeds above charts", () => {
    assert.match(admin, /AttentionPanel/);
    assert.match(admin, /AdminCharts/);
    assert.match(admin, /AdminOpsFeeds/);
    assert.ok(
      admin.indexOf("<AdminOpsFeeds") < admin.indexOf("<AdminCharts"),
      "live feeds should render before charts",
    );
    assert.equal(admin.includes("QuickActions"), false);
    assert.equal(admin.includes("MobileCollapsible"), false);
    assert.equal(admin.includes("dashboard.communitySnapshot"), false);
    assert.equal(admin.includes("dashboard.financeSnapshot"), false);
  });
});
