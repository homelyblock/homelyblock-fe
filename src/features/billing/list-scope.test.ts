import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { billingListOmitsPeriod } from "./list-scope.ts";

describe("billingListOmitsPeriod", () => {
  it("omits period only for OVERDUE so deep-links can show all overdue bills", () => {
    assert.equal(billingListOmitsPeriod("OVERDUE"), true);
  });

  it("keeps normal navigation and other status filters period-scoped", () => {
    assert.equal(billingListOmitsPeriod(""), false);
    assert.equal(billingListOmitsPeriod("PUBLISHED"), false);
    assert.equal(billingListOmitsPeriod("PARTIALLY_PAID"), false);
    assert.equal(billingListOmitsPeriod("PAID"), false);
    assert.equal(billingListOmitsPeriod("DRAFT"), false);
    assert.equal(billingListOmitsPeriod("CANCELLED"), false);
  });
});
