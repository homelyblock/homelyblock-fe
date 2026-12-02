import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { visitorActionVisibility } from "./visitor-actions.ts";

describe("visitorActionVisibility", () => {
  const base = {
    unitId: "unit-1",
    currentUserId: "user-1",
    createdByUserId: "user-2",
    entryType: "EXPECTED" as const,
    canManage: false,
  };

  it("hides approve/reject for gate operators without a matching resident unit", () => {
    const actions = visitorActionVisibility({
      ...base,
      status: "PENDING",
      gateOps: true,
      residentUnitId: null,
    });
    assert.equal(actions.approveReject, false);
    assert.equal(actions.cancel, false);
    assert.equal(actions.checkIn, false);
    assert.equal(actions.checkOut, false);
  });

  it("lets guards cancel only their own walk-ins", () => {
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "PENDING",
        entryType: "WALK_IN",
        createdByUserId: "user-1",
        gateOps: true,
        canManage: false,
        residentUnitId: null,
      }).cancel,
      true,
    );
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "APPROVED",
        entryType: "WALK_IN",
        createdByUserId: "user-1",
        gateOps: true,
        canManage: false,
        residentUnitId: null,
      }).cancel,
      true,
    );
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "PENDING",
        entryType: "EXPECTED",
        createdByUserId: "user-2",
        gateOps: true,
        canManage: false,
        residentUnitId: null,
      }).cancel,
      false,
    );
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "PENDING",
        entryType: "WALK_IN",
        createdByUserId: "other-guard",
        gateOps: true,
        canManage: false,
        residentUnitId: null,
      }).cancel,
      false,
    );
  });

  it("lets society admins cancel society-wide", () => {
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "PENDING",
        entryType: "EXPECTED",
        createdByUserId: "user-2",
        gateOps: true,
        canManage: true,
        residentUnitId: null,
      }).cancel,
      true,
    );
  });

  it("shows check-in only for approved visitors with gate ops", () => {
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "APPROVED",
        gateOps: true,
        residentUnitId: null,
      }).checkIn,
      true,
    );
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "APPROVED",
        gateOps: false,
        residentUnitId: null,
      }).checkIn,
      false,
    );
  });

  it("shows check-out only for checked-in visitors with gate ops", () => {
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "CHECKED_IN",
        gateOps: true,
        residentUnitId: null,
      }).checkOut,
      true,
    );
    assert.equal(
      visitorActionVisibility({
        ...base,
        status: "CHECKED_IN",
        gateOps: true,
        residentUnitId: null,
      }).cancel,
      false,
    );
  });

  it("lets residents approve and cancel their own unit requests", () => {
    const actions = visitorActionVisibility({
      ...base,
      status: "PENDING",
      gateOps: false,
      residentUnitId: "unit-1",
      createdByUserId: "user-1",
    });
    assert.equal(actions.approveReject, true);
    assert.equal(actions.cancel, true);
    assert.equal(actions.checkIn, false);
  });

  it("denies cancel for terminal statuses", () => {
    for (const status of [
      "CHECKED_IN",
      "CHECKED_OUT",
      "REJECTED",
      "CANCELLED",
      "EXPIRED",
    ] as const) {
      assert.equal(
        visitorActionVisibility({
          ...base,
          status,
          entryType: "WALK_IN",
          createdByUserId: "user-1",
          gateOps: true,
          canManage: false,
          residentUnitId: null,
        }).cancel,
        false,
        status,
      );
    }
  });
});
