import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { EVERGREEN_IVORY_COLORS } from "../themes/theme-colors.ts";
import { buildWebManifest } from "./web-manifest.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");

function pngSize(path: string) {
  const buf = readFileSync(path);
  assert.equal(buf[0], 0x89);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("web app manifest", () => {
  it("declares HomelyBlock identity and themeable chrome colors", () => {
    const data = buildWebManifest({
      themeColor: EVERGREEN_IVORY_COLORS.primary,
      backgroundColor: EVERGREEN_IVORY_COLORS.background,
    });
    assert.equal(data.name, "HomelyBlock");
    assert.equal(data.short_name, "HomelyBlock");
    assert.equal(data.display, "standalone");
    assert.equal(data.start_url, "/");
    assert.equal(data.scope, "/");
    assert.equal(data.theme_color, EVERGREEN_IVORY_COLORS.primary);
    assert.equal(data.background_color, EVERGREEN_IVORY_COLORS.background);
    assert.ok(!String(data.start_url).includes("token"));
    assert.ok(!String(data.start_url).includes("?"));
    assert.ok(data.icons?.some((icon) => icon.purpose === "maskable"));
    assert.ok(data.icons?.some((icon) => icon.sizes === "192x192"));
    assert.ok(data.icons?.some((icon) => icon.sizes === "512x512"));
    const shortcuts = data.shortcuts ?? [];
    for (const shortcut of shortcuts) {
      assert.ok(
        shortcut.url === "/sign-in" || shortcut.url === "/societies",
        `unexpected shortcut ${shortcut.url}`,
      );
    }
  });

  it("accepts non-Evergreen theme colors for chrome metadata", () => {
    const data = buildWebManifest({
      themeColor: "#4b9dd8",
      backgroundColor: "#f5f8fb",
    });
    assert.equal(data.theme_color, "#4b9dd8");
    assert.equal(data.background_color, "#f5f8fb");
  });

  it("ships icon files matching declared dimensions", () => {
    assert.deepEqual(pngSize(join(ROOT, "public/icons/icon-192.png")), {
      width: 192,
      height: 192,
    });
    assert.deepEqual(pngSize(join(ROOT, "public/icons/icon-512.png")), {
      width: 512,
      height: 512,
    });
    assert.deepEqual(pngSize(join(ROOT, "public/icons/icon-maskable-512.png")), {
      width: 512,
      height: 512,
    });
    assert.deepEqual(pngSize(join(ROOT, "public/icons/apple-touch-icon.png")), {
      width: 180,
      height: 180,
    });
    assert.deepEqual(pngSize(join(ROOT, "public/brand/logo-mark.png")), {
      width: 512,
      height: 512,
    });
    assert.deepEqual(pngSize(join(ROOT, "public/brand/og.png")), {
      width: 1200,
      height: 630,
    });
  });
});
