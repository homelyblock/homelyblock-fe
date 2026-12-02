import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "button.tsx"),
  "utf8",
);

describe("button mobile touch sizes", () => {
  it("enlarges compact sizes on phones while keeping denser md+ chrome", () => {
    assert.match(source, /sm: "h-11 min-h-11[\s\S]*?md:h-7/);
    assert.match(source, /icon: "size-11 md:size-8"/);
    assert.match(source, /"icon-sm":\s*\n\s*"size-11[\s\S]*?md:size-7/);
  });

  it("keeps the default size at the 44px floor on all breakpoints", () => {
    assert.match(source, /default:\s*\n\s*"h-11 gap-1\.5/);
  });
});
