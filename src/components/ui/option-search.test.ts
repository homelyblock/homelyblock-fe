import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "option-search.tsx"),
  "utf8",
);
const members = readFileSync(
  join(
    dirname(fileURLToPath(import.meta.url)),
    "../../features/society-structure/components/members-panel.tsx",
  ),
  "utf8",
);
const walkIn = readFileSync(
  join(
    dirname(fileURLToPath(import.meta.url)),
    "../../features/visitors/components/walk-in-visitor-form.tsx",
  ),
  "utf8",
);

describe("option search submit mode", () => {
  it("supports click-to-search without live typing commits", () => {
    assert.match(source, /requireSubmit/);
    assert.match(source, /commit\(\)/);
    assert.match(source, /Search/);
  });

  it("uses icon search on memberships list and add/edit unit finders", () => {
    assert.match(members, /member-list-search[\s\S]*type="submit"/);
    assert.match(members, /id="member-unit-search"[\s\S]*requireSubmit/);
    assert.match(members, /id="edit-member-unit-search"[\s\S]*requireSubmit/);
  });

  it("uses click-to-search on walk-in unit finder", () => {
    assert.match(walkIn, /id="walkin-unit-search"[\s\S]*requireSubmit/);
  });
});
