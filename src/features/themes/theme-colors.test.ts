import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { themeFormSchema } from "./schemas.ts";
import {
  colorsToCssDeclarations,
  colorsToDarkCssDeclarations,
  contrastRatio,
  EVERGREEN_IVORY_COLORS,
  evaluateContrast,
  isValidHex,
  normalizeHex,
} from "./theme-colors.ts";

describe("theme-colors", () => {
  it("validates hex colors", () => {
    assert.equal(isValidHex("#244c3a"), true);
    assert.equal(isValidHex("#abc"), true);
    assert.equal(isValidHex("244c3a"), false);
  });

  it("normalizes short hex", () => {
    assert.equal(normalizeHex("#AbC"), "#aabbcc");
  });

  it("evaluates evergreen ivory without critical contrast failures", () => {
    const warnings = evaluateContrast(EVERGREEN_IVORY_COLORS);
    assert.equal(
      warnings.every((warning) => warning.severity !== "critical"),
      true,
    );
  });

  it("flags weak contrast", () => {
    const warnings = evaluateContrast({
      ...EVERGREEN_IVORY_COLORS,
      textSecondary: "#d0d0d0",
      surface: "#ffffff",
    });
    assert.equal(
      warnings.some((warning) => warning.pair.includes("Secondary text")),
      true,
    );
  });

  it("computes contrast ratio for black on white", () => {
    assert.ok(contrastRatio("#000000", "#ffffff") > 20);
  });

  it("builds css declarations for light tokens and aliases", () => {
    const css = colorsToCssDeclarations(EVERGREEN_IVORY_COLORS);
    assert.match(css, /--theme-primary:#244c3a/);
    assert.match(css, /--theme-bg:#f7f6f0/);
    assert.match(css, /--theme-forest:#244c3a/);
  });

  it("builds dark adaptations from brand colors", () => {
    const css = colorsToDarkCssDeclarations(EVERGREEN_IVORY_COLORS);
    assert.match(css, /--theme-bg:#121916/);
    assert.match(css, /--theme-primary:#dce8de/);
  });
});

describe("themeFormSchema", () => {
  it("accepts a valid theme payload", () => {
    const parsed = themeFormSchema.safeParse({
      name: "Cloud Sky",
      description: "Soft blues",
      colors: EVERGREEN_IVORY_COLORS,
    });
    assert.equal(parsed.success, true);
  });

  it("rejects short names and invalid hex", () => {
    const parsed = themeFormSchema.safeParse({
      name: "A",
      colors: { ...EVERGREEN_IVORY_COLORS, primary: "blue" },
    });
    assert.equal(parsed.success, false);
  });
});
