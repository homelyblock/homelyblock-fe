import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "status-views.tsx"),
  "utf8",
);
const pageHeader = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "page-header.tsx"),
  "utf8",
);

describe("status-views shared patterns", () => {
  it("exposes list and dashboard loading skeletons with accessible labels", () => {
    assert.match(source, /variant\?:\s*"dashboard"\s*\|\s*"list"/);
    assert.match(source, /role="status"/);
    assert.match(source, /aria-label=\{label\}/);
    assert.match(source, /sr-only/);
  });

  it("keeps EmptyState action-oriented and QueryError retryable", () => {
    assert.match(source, /export function EmptyState/);
    assert.match(source, /export function QueryError/);
    assert.match(source, /onRetry/);
    assert.match(source, /role="alert"/);
    assert.match(source, /min-h-11/);
  });
});

describe("page-header", () => {
  it("keeps a wrapping title/description/actions layout", () => {
    assert.match(pageHeader, /page-title/);
    assert.match(pageHeader, /text-muted-foreground/);
    assert.match(pageHeader, /actions/);
    assert.match(pageHeader, /flex-wrap/);
  });
});
