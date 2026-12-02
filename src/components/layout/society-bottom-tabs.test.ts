import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "society-bottom-tabs.tsx"),
  "utf8",
);

describe("society bottom tabs readability", () => {
  it("uses readable label and badge typography on phone tabs", () => {
    assert.match(source, /text-xs/);
    assert.match(source, /text-\[11px\]/);
    assert.equal(source.includes("text-[10px]"), false);
    assert.equal(source.includes("text-[9px]"), false);
  });

  it("keeps the existing five-slot primary + More structure", () => {
    assert.match(source, /grid-cols-5/);
    assert.match(source, /shell\.more/);
    assert.match(source, /requestSocietyNavOpen/);
  });

  it("registers society tab chrome for bottom banner offset", () => {
    assert.match(source, /SOCIETY_TABS_CLASS/);
    assert.match(source, /document\.documentElement\.classList\.add/);
  });
});

