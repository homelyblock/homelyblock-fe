import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatUnitLabel } from "./unit-label.ts";

describe("formatUnitLabel", () => {
  it("includes building name when present", () => {
    assert.equal(
      formatUnitLabel({ unitNumber: "101", buildingName: "Wing-A" }),
      "Wing-A – 101",
    );
  });

  it("falls back to unit number alone", () => {
    assert.equal(
      formatUnitLabel({ unitNumber: "101", buildingName: null }),
      "101",
    );
  });
});
