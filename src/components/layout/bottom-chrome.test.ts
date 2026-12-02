import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import {
  SOCIETY_TABS_CLASS,
  SOCIETY_TABS_HEIGHT_REM,
} from "./bottom-chrome.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const globals = readFileSync(join(ROOT, "app/globals.css"), "utf8");
const tabsSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "society-bottom-tabs.tsx"),
  "utf8",
);
const pwaSource = readFileSync(
  join(ROOT, "features/pwa/pwa-provider.tsx"),
  "utf8",
);
const cookieSource = readFileSync(
  join(ROOT, "features/marketing/cookie-consent.tsx"),
  "utf8",
);
const hostSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "bottom-banner-host.tsx"),
  "utf8",
);

describe("bottom chrome collision strategy", () => {
  it("defines shared CSS variables for tab offset and banner padding", () => {
    assert.equal(SOCIETY_TABS_CLASS, "hb-society-tabs");
    assert.equal(SOCIETY_TABS_HEIGHT_REM, 3.5);
    assert.match(globals, /--hb-bottom-chrome/);
    assert.match(globals, /--hb-bottom-banner-pad/);
    assert.match(globals, /html\.hb-society-tabs/);
    assert.match(globals, /\.hb-bottom-banner-host/);
    assert.match(globals, /\.hb-bottom-banner-host:empty/);
  });

  it("clears the tab chrome offset at the desktop breakpoint", () => {
    assert.match(
      globals,
      /@media \(min-width: 768px\)[\s\S]*html\.hb-society-tabs[\s\S]*--hb-bottom-chrome:\s*0px/,
    );
  });

  it("toggles the society tabs class from the bottom tab bar", () => {
    assert.match(tabsSource, /SOCIETY_TABS_CLASS/);
    assert.match(tabsSource, /classList\.add\(SOCIETY_TABS_CLASS\)/);
    assert.match(tabsSource, /classList\.remove\(SOCIETY_TABS_CLASS\)/);
  });

  it("stacks cookie and PWA banners in one host without independent bottom-0 shells", () => {
    assert.match(hostSource, /hb-bottom-banner-host/);
    assert.match(hostSource, /CookieConsent/);
    assert.match(pwaSource, /BottomBannerHost/);
    assert.equal(cookieSource.includes("fixed inset-x-0 bottom-0"), false);
    assert.equal(
      pwaSource.includes(
        'fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
      ),
      false,
    );
  });
});
