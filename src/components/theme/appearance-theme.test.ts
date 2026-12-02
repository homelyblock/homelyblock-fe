import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APPEARANCE_THEME_BOOT_SCRIPT,
  DEFAULT_THEME_CHOICE,
  THEME_STORAGE_KEY,
  resolveThemeChoice,
  themeUsesDarkClass,
} from "./appearance-theme.ts";

describe("appearance theme default", () => {
  it("defaults missing or invalid storage to light", () => {
    assert.equal(DEFAULT_THEME_CHOICE, "light");
    assert.equal(resolveThemeChoice(null), "light");
    assert.equal(resolveThemeChoice(undefined), "light");
    assert.equal(resolveThemeChoice(""), "light");
    assert.equal(resolveThemeChoice("auto"), "light");
    assert.equal(resolveThemeChoice("LIGHT"), "light");
  });

  it("preserves explicit light, dark, and system preferences", () => {
    assert.equal(resolveThemeChoice("light"), "light");
    assert.equal(resolveThemeChoice("dark"), "dark");
    assert.equal(resolveThemeChoice("system"), "system");
  });

  it("applies dark class only for dark or system+OS-dark", () => {
    assert.equal(themeUsesDarkClass("light", true), false);
    assert.equal(themeUsesDarkClass("light", false), false);
    assert.equal(themeUsesDarkClass("dark", false), true);
    assert.equal(themeUsesDarkClass("dark", true), true);
    assert.equal(themeUsesDarkClass("system", true), true);
    assert.equal(themeUsesDarkClass("system", false), false);
  });

  it("keeps boot script aligned with light-default dark rules", () => {
    assert.match(APPEARANCE_THEME_BOOT_SCRIPT, new RegExp(`getItem\\("${THEME_STORAGE_KEY}"\\)`));
    assert.match(
      APPEARANCE_THEME_BOOT_SCRIPT,
      /t==="dark"\|\|\(t==="system"&&matchMedia\("\(prefers-color-scheme: dark\)"\)\.matches\)/,
    );
    assert.equal(
      APPEARANCE_THEME_BOOT_SCRIPT.includes('t!=="light"'),
      false,
      "boot script must not treat unset storage as system",
    );
  });
});
