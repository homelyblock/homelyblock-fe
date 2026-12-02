import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const hook = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "use-attention-counts.ts"),
  "utf8",
);
const sidebar = readFileSync(
  join(root, "components/layout/society-sidebar.tsx"),
  "utf8",
);
const tabs = readFileSync(
  join(root, "components/layout/society-bottom-tabs.tsx"),
  "utf8",
);
const admin = readFileSync(
  join(root, "features/dashboard/components/admin-dashboard.tsx"),
  "utf8",
);
const userSearch = readFileSync(
  join(root, "features/societies/components/user-search-selector.tsx"),
  "utf8",
);
const noticeForm = readFileSync(
  join(root, "features/notices/components/notice-form.tsx"),
  "utf8",
);
const noticesList = readFileSync(
  join(root, "features/notices/components/notices-list.tsx"),
  "utf8",
);

describe("shared attention counts", () => {
  it("uses one stale/refetch policy and is consumed by shell + dashboard", () => {
    assert.match(hook, /staleTime:\s*ATTENTION_STALE_MS/);
    assert.match(hook, /refetchOnWindowFocus:\s*false/);
    assert.match(sidebar, /useAttentionCounts/);
    assert.match(tabs, /useAttentionCounts/);
    assert.match(admin, /useAttentionQuery/);
    assert.equal(sidebar.includes("fetchAttention"), false);
    assert.equal(tabs.includes("fetchAttention"), false);
  });
});

describe("user search click-to-search", () => {
  it("requires an explicit search action and gates the API on submitted query", () => {
    assert.match(userSearch, /Search/);
    assert.match(userSearch, /runSearch/);
    assert.match(userSearch, /submitted\.length >= 2/);
    assert.equal(userSearch.includes("setTimeout"), false);
    assert.match(userSearch, /disabled=\{!canSubmit/);
  });
});

describe("notice form and list stabilization", () => {
  it("resets create state and gates building fetches by audience", () => {
    assert.match(noticeForm, /resetCreateFields/);
    assert.match(noticeForm, /enabled:\s*needsBuilding/);
    assert.match(noticeForm, /value=\{title\}/);
    assert.match(noticeForm, /form\.reset\(\)/);
  });

  it("uses denser list-row cards and clearer date labels", () => {
    assert.match(noticesList, /list-row/);
    assert.match(noticesList, /font-semibold/);
    assert.match(noticesList, /sm:text-base/);
    assert.match(noticesList, /status === "DRAFT"/);
  });
});
