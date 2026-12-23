import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { t } from "../../i18n/index.ts";
import { LOCALES } from "../../i18n/types.ts";
import {
  badgeLabel,
  NOTIFICATION_MESSAGE_KEYS,
  notificationText,
  societyIdFromPath,
} from "./present.ts";

const src = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (path: string) => readFileSync(join(src, path), "utf8");

describe("notification text", () => {
  it("fills every message in every language", () => {
    const params = {
      visitorName: "Ravi",
      title: "Leak",
      invoiceNumber: "INV-1",
      status: "RESOLVED",
    };
    for (const locale of LOCALES) {
      for (const type of Object.keys(NOTIFICATION_MESSAGE_KEYS)) {
        const text = notificationText({ type, params }, (key, vars) =>
          t(locale, key, vars),
        );
        assert.doesNotMatch(text, /[{}]|notifications\.|status\./, `${locale} ${type}`);
      }
    }
  });

  it("translates the status and survives unknown types", () => {
    const en = (key: string, vars?: Record<string, string | number>) =>
      t("en", key, vars);
    assert.match(
      notificationText(
        { type: "complaint.updated", params: { title: "Leak", status: "IN_PROGRESS" } },
        en,
      ),
      /In progress/,
    );
    assert.equal(
      notificationText({ type: "future.type", params: {} }, en),
      t("en", "notifications.generic"),
    );
  });

  it("caps the badge and reads the society from the path", () => {
    assert.equal(badgeLabel(7), "7");
    assert.equal(badgeLabel(120), "99+");
    assert.equal(societyIdFromPath("/societies/abc/visitors"), "abc");
    assert.equal(societyIdFromPath("/societies/new"), null);
    assert.equal(societyIdFromPath("/profile"), null);
  });
});

describe("push wiring", () => {
  it("removes push on explicit sign-out but not on idle sign-out", () => {
    assert.match(
      read("features/auth/components/sign-out-button.tsx"),
      /disablePushForSignOut/,
    );
    assert.doesNotMatch(
      read("features/auth/components/idle-session-watch.tsx"),
      /disablePush/,
    );
  });

  it("opens only same-origin pages from a push", () => {
    const sw = read("../public/sw.js");
    assert.match(sw, /addEventListener\("push"/);
    assert.match(sw, /url\.origin === self\.location\.origin/);
  });
});
