import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  attentionStatusFilter,
  dashboardAttentionHref,
  societyNavAttentionHref,
  withStatusQuery,
} from "./attention-links.ts";

describe("attentionStatusFilter", () => {
  it("maps visitors to PENDING for admin and resident", () => {
    assert.equal(
      attentionStatusFilter("visitors", { canManage: true, source: "nav" }),
      "PENDING",
    );
    assert.equal(
      attentionStatusFilter("visitors", {
        canManage: false,
        source: "dashboard",
      }),
      "PENDING",
    );
  });

  it("leaves guard visitor attention unfiltered (APPROVED + CHECKED_IN)", () => {
    assert.equal(
      attentionStatusFilter("visitors", {
        canManage: false,
        canGate: true,
        source: "nav",
      }),
      null,
    );
    assert.equal(
      attentionStatusFilter("visitors", {
        canManage: true,
        canGate: true,
        source: "nav",
      }),
      "PENDING",
      "admins still deep-link to PENDING even though they can gate",
    );
  });

  it("maps members to INVITED for managers only", () => {
    assert.equal(
      attentionStatusFilter("members", { canManage: true, source: "nav" }),
      "INVITED",
    );
    assert.equal(
      attentionStatusFilter("members", { canManage: false, source: "nav" }),
      null,
    );
  });

  it("maps billing to OVERDUE for managers only", () => {
    assert.equal(
      attentionStatusFilter("billing", {
        canManage: true,
        source: "dashboard",
      }),
      "OVERDUE",
    );
    assert.equal(
      attentionStatusFilter("billing", {
        canManage: false,
        source: "dashboard",
      }),
      null,
    );
  });

  it("maps resident nav complaints to RESOLVED and leaves admin/dashboard unfiltered", () => {
    assert.equal(
      attentionStatusFilter("complaints", {
        canManage: false,
        source: "nav",
      }),
      "RESOLVED",
    );
    assert.equal(
      attentionStatusFilter("complaints", {
        canManage: false,
        source: "dashboard",
      }),
      null,
    );
    assert.equal(
      attentionStatusFilter("complaints", {
        canManage: true,
        source: "nav",
      }),
      null,
    );
  });

  it("does not invent an unread filter for notices", () => {
    assert.equal(
      attentionStatusFilter("notices", { canManage: true, source: "nav" }),
      null,
    );
    assert.equal(
      attentionStatusFilter("notices", {
        canManage: false,
        source: "dashboard",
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

describe("societyNavAttentionHref", () => {
  it("applies filters only when attention count is positive", () => {
    const base = "/societies/soc/visitors";
    assert.equal(
      societyNavAttentionHref("soc", "visitors", {
        canManage: true,
        attentionCount: 0,
        baseHref: base,
      }),
      base,
    );
    assert.equal(
      societyNavAttentionHref("soc", "visitors", {
        canManage: true,
        attentionCount: 2,
        baseHref: base,
      }),
      `${base}?status=PENDING`,
    );
  });

  it("applies resident complaint RESOLVED filter from nav badges", () => {
    assert.equal(
      societyNavAttentionHref("soc", "complaints", {
        canManage: false,
        attentionCount: 1,
        baseHref: "/societies/soc/complaints",
      }),
      "/societies/soc/complaints?status=RESOLVED",
    );
  });

  it("leaves non-attention nav keys unchanged", () => {
    assert.equal(
      societyNavAttentionHref("soc", "overview", {
        canManage: true,
        attentionCount: 5,
        baseHref: "/societies/soc",
      }),
      "/societies/soc",
    );
  });

  it("does not force PENDING for guard visitor badges", () => {
    assert.equal(
      societyNavAttentionHref("soc", "visitors", {
        canManage: false,
        canGate: true,
        attentionCount: 3,
        baseHref: "/societies/soc/visitors",
      }),
      "/societies/soc/visitors",
    );
  });
});
