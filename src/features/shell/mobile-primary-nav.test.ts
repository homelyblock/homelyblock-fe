import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { visibleSocietyNav } from "./nav-items.ts";
import {
  assertMobileNavPartition,
  isMobilePrimaryTab,
  mobileMoreNav,
  mobilePrimaryTabKeysForAudience,
  mobilePrimaryTabs,
  resolveSocietyNavAudience,
} from "./mobile-primary-nav.ts";

describe("mobile primary nav", () => {
  it("maps manage capability to resident vs manager audiences", () => {
    assert.equal(resolveSocietyNavAudience(false), "resident");
    assert.equal(resolveSocietyNavAudience(true), "manager");
  });

  it("uses everyday destinations for residents", () => {
    assert.deepEqual(mobilePrimaryTabs(false), [
      "overview",
      "notices",
      "billing",
      "complaints",
    ]);
  });

  it("uses management destinations for society admins and platform owners in a society", () => {
    assert.deepEqual(mobilePrimaryTabs(true), [
      "overview",
      "members",
      "billing",
      "units",
    ]);
  });

  it("selects the security audience for gate-only operators", () => {
    assert.deepEqual(mobilePrimaryTabKeysForAudience("security"), [
      "overview",
      "visitors",
    ]);
    assert.equal(resolveSocietyNavAudience(false), "resident");
    assert.equal(resolveSocietyNavAudience(true), "manager");
    assert.equal(
      resolveSocietyNavAudience(false, {
        canGate: true,
        canAccessCommunityModules: false,
      }),
      "security",
    );
    assert.equal(
      resolveSocietyNavAudience(true, {
        canGate: true,
        canAccessCommunityModules: true,
      }),
      "manager",
      "admins keep manager tabs even though they can gate",
    );
  });

  it("puts only secondary modules behind More and avoids duplicates", () => {
    const residentMore = mobileMoreNav(false).map((item) => item.key);
    assert.deepEqual(residentMore, [
      "household",
      "visitors",
      "regularVisitors",
      "services",
      "settings",
    ]);
    assert.equal(isMobilePrimaryTab("complaints", false), true);
    assert.equal(isMobilePrimaryTab("visitors", false), false);

    const guardOptions = {
      includeHousehold: false,
      canAccessCommunityModules: false,
      canGate: true,
    };
    const guardVisible = mobilePrimaryTabs(false, guardOptions);
    assert.deepEqual(guardVisible, ["overview", "visitors"]);
    assert.equal(
      resolveSocietyNavAudience(false, guardOptions),
      "security",
    );
    assert.deepEqual(mobileMoreNav(false, guardOptions).map((item) => item.key), [
      "regularVisitors",
      "settings",
    ]);
    assert.equal(assertMobileNavPartition(false, guardOptions), true);
    assert.equal(assertMobileNavPartition(false), true);

    const adminMore = mobileMoreNav(true).map((item) => item.key);
    assert.ok(adminMore.includes("buildings"));
    assert.ok(adminMore.includes("notices"));
    assert.ok(adminMore.includes("visitors"));
    assert.ok(adminMore.includes("complaints"));
    assert.ok(adminMore.includes("residents"));
    assert.ok(adminMore.includes("services"));
    assert.ok(!adminMore.includes("members"));
    assert.ok(!adminMore.includes("billing"));
    assert.ok(!adminMore.includes("units"));
    assert.ok(!adminMore.includes("overview"));
    assert.equal(assertMobileNavPartition(true), true);
  });

  it("never surfaces admin-only primaries to residents", () => {
    const residentVisible = new Set(
      visibleSocietyNav(false).map((item) => item.key),
    );
    for (const key of mobilePrimaryTabs(false)) {
      assert.ok(residentVisible.has(key), key);
      assert.equal(
        visibleSocietyNav(false).find((item) => item.key === key)?.adminOnly,
        false,
      );
    }
  });

  it("respects household visibility in More", () => {
    const keys = mobileMoreNav(false, { includeHousehold: false }).map(
      (item) => item.key,
    );
    assert.equal(keys.includes("household"), false);
    assert.equal(assertMobileNavPartition(false, { includeHousehold: false }), true);
  });

  it("filters preferred tabs that are not visible for the audience", () => {
    assert.deepEqual(
      mobilePrimaryTabs(false, { audience: "manager" }),
      ["overview", "billing"],
    );
  });
});
