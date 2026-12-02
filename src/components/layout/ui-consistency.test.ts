import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function read(path: string) {
  return readFileSync(join(root, path), "utf8");
}

const modules = [
  "features/notices/components/notices-list.tsx",
  "features/visitors/components/visitors-list.tsx",
  "features/households/components/household-list.tsx",
  "features/services/components/services-list.tsx",
  "features/billing/components/billing-overview.tsx",
  "features/complaints/components/complaints-overview.tsx",
  "features/society-structure/components/members-panel.tsx",
  "features/society-structure/components/units-panel.tsx",
  "features/society-structure/components/buildings-panel.tsx",
];

describe("Batch G module consistency", () => {
  for (const path of modules) {
    it(`${path} uses PageHeader, EmptyState, LoadingSkeleton, and QueryError`, () => {
      const source = read(path);
      assert.match(source, /PageHeader/);
      assert.match(source, /EmptyState/);
      assert.match(source, /LoadingSkeleton/);
      assert.match(source, /QueryError/);
      assert.equal(source.includes('border-dashed border-input'), false);
    });

    it(`${path} uses shared list-row or module-list tokens`, () => {
      const source = read(path);
      assert.ok(
        /list-row|module-list/.test(source),
        `${path} should use list-row or module-list`,
      );
      assert.equal(source.includes("divide-y divide-border"), false);
    });
  }

  it("surfaces Your societies in the More drawer switcher", () => {
    const sidebar = read("components/layout/society-sidebar.tsx");
    assert.match(sidebar, /shell\.yourSocieties/);
    assert.match(sidebar, /h-11/);
    assert.match(sidebar, /query\.isLoading/);
    assert.match(sidebar, /query\.isError/);
  });
});

describe("mobile UI foundation", () => {
  it("exposes entity identity and responsive action menu", () => {
    const identity = read("components/ui/entity-identity.tsx");
    const actions = read("components/ui/action-menu.tsx");
    assert.match(identity, /PersonAvatar/);
    assert.match(identity, /EntityIdentity/);
    assert.match(actions, /ActionMenu/);
    assert.match(actions, /moreActions/);
    assert.match(actions, /md:hidden/);
  });

  it("keeps PageHeader actions full-width on phones", () => {
    const header = read("components/layout/page-header.tsx");
    assert.match(header, /flex-col/);
    assert.match(header, /md:flex-row/);
    assert.match(header, /w-full/);
  });
});
