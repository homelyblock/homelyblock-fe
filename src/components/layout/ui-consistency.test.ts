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

  it("keeps society switcher controls in the sidebar header", () => {
    const sidebar = read("components/layout/society-sidebar.tsx");
    assert.match(sidebar, /shell\.switchSociety/);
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

  it("defines shared premium surface and chrome tokens", () => {
    const css = read("app/globals.css");
    assert.match(css, /\.page-shell/);
    assert.match(css, /\.form-section/);
    assert.match(css, /\.icon-tile/);
    assert.match(css, /\.nav-item/);
    assert.match(css, /\.empty-hint/);
    assert.match(css, /\.inline-alert/);
    assert.match(css, /\.app-chrome/);
    assert.match(css, /--theme-space-4/);
  });

  it("wires mobile society nav trigger into the top bar", () => {
    const topBar = read("components/layout/top-bar.tsx");
    assert.match(topBar, /SocietyNavTrigger/);
    assert.match(topBar, /app-chrome/);
  });
});
