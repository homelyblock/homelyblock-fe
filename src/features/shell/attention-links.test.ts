import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  attentionStatusFilter,
  dashboardAttentionHref,
  withStatusQuery,
} from "./attention-links.ts";

describe("attentionStatusFilter", () => {
  it("maps visitors to PENDING for admin and resident", () => {
    assert.equal(
      attentionStatusFilter("visitors", { canManage: true }),
      "PENDING",
    );
    assert.equal(
      attentionStatusFilter("visitors", {
        canManage: false,
      }),
      "PENDING",
    );
  });

  it("leaves guard visitor attention unfiltered (APPROVED + CHECKED_IN)", () => {
    assert.equal(
      attentionStatusFilter("visitors", {
        canManage: false,
        canGate: true,
      }),
      null,
    );
    assert.equal(
      attentionStatusFilter("visitors", {
        canManage: true,
        canGate: true,
      }),
      "PENDING",
      "admins still deep-link to PENDING even though they can gate",
    );
  });

  it("maps members to INVITED for managers only", () => {
    assert.equal(
      attentionStatusFilter("members", { canManage: true }),
      "INVITED",
    );
    assert.equal(
      attentionStatusFilter("members", { canManage: false }),
      null,
    );
  });

  it("maps billing to OVERDUE for managers only", () => {
    assert.equal(
      attentionStatusFilter("billing", {
        canManage: true,
      }),
      "OVERDUE",
    );
    assert.equal(
      attentionStatusFilter("billing", {
        canManage: false,
      }),
      null,
    );
  });

  it("leaves complaints unfiltered because open work spans statuses", () => {
    assert.equal(attentionStatusFilter("complaints", { canManage: false }), null);
    assert.equal(attentionStatusFilter("complaints", { canManage: true }), null);
  });

  it("does not invent an unread filter for notices", () => {
    assert.equal(
      attentionStatusFilter("notices", { canManage: true }),
      null,
    );
    assert.equal(
      attentionStatusFilter("notices", {
        canManage: false,
      }),
      null,
    );
  });
});

describe("withStatusQuery", () => {
  it("appends status without duplicating the parameter", () => {
    assert.equal(
      withStatusQuery("/societies/s1/visitors", "PENDING"),
      "/societies/s1/visitors?status=PENDING",
    );
    assert.equal(
      withStatusQuery("/societies/s1/visitors?status=APPROVED", "PENDING"),
      "/societies/s1/visitors?status=PENDING",
    );
    assert.equal(withStatusQuery("/societies/s1/visitors", null), "/societies/s1/visitors");
  });
});

describe("dashboardAttentionHref", () => {
  it("filters supported admin cards and leaves unsupported plain", () => {
    assert.equal(
      dashboardAttentionHref("soc", "visitors", { canManage: true }),
      "/societies/soc/visitors?status=PENDING",
    );
    assert.equal(
      dashboardAttentionHref("soc", "members", { canManage: true }),
      "/societies/soc/members?status=INVITED",
    );
    assert.equal(
      dashboardAttentionHref("soc", "billing", { canManage: true }),
      "/societies/soc/billing?status=OVERDUE",
    );
    assert.equal(
      dashboardAttentionHref("soc", "complaints", { canManage: true }),
      "/societies/soc/complaints",
    );
    assert.equal(
      dashboardAttentionHref("soc", "notices", { canManage: true }),
      "/societies/soc/notices",
    );
  });

  it("filters resident visitor cards and leaves multi-status cards plain", () => {
    assert.equal(
      dashboardAttentionHref("soc", "visitors", { canManage: false }),
      "/societies/soc/visitors?status=PENDING",
    );
    assert.equal(
      dashboardAttentionHref("soc", "billing", { canManage: false }),
      "/societies/soc/billing",
    );
    assert.equal(
      dashboardAttentionHref("soc", "complaints", { canManage: false }),
      "/societies/soc/complaints",
    );
    assert.equal(
      dashboardAttentionHref("soc", "notices", { canManage: false }),
      "/societies/soc/notices",
    );
  });
});
