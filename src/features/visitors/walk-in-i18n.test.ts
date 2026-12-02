import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { t } from "../../i18n/index.ts";

const root = dirname(fileURLToPath(import.meta.url));
const walkIn = readFileSync(
  join(root, "components/walk-in-visitor-form.tsx"),
  "utf8",
);
const list = readFileSync(join(root, "components/visitors-list.tsx"), "utf8");

const walkInKeys = [
  "work.walkInTitle",
  "work.walkInHelp",
  "work.walkInFailed",
  "work.notesOptional",
  "work.registerWalkIn",
  "feedback.walkInRegistered",
  "validation.validDate",
  "common.checkFields",
  "common.saving",
  "directory.unitsFailed",
] as const;

describe("walk-in and visitor list localization", () => {
  it("wires walk-in form copy through i18n keys", () => {
    assert.match(walkIn, /t\("work\.walkInTitle"\)/);
    assert.match(walkIn, /t\("feedback\.walkInRegistered"\)/);
    assert.match(walkIn, /t\("work\.registerWalkIn"\)/);
    assert.match(walkIn, /t\("work\.notesOptional"\)/);
    assert.match(walkIn, /t\("validation\.validDate"\)/);
    assert.doesNotMatch(walkIn, /title="Register walk-in visitor"/);
    assert.doesNotMatch(walkIn, /Notes \(optional\)/);
  });

  it("localizes expected-time text on the visitors list", () => {
    assert.match(list, /t\("detail\.expected"\)/);
    assert.doesNotMatch(list, /Expected \{formatDateTime/);
  });

  it("resolves walk-in keys in English, Marathi, and Hindi", () => {
    for (const key of walkInKeys) {
      assert.notEqual(t("en", key), key, key);
      assert.notEqual(t("mr", key), key, key);
      assert.notEqual(t("hi", key), key, key);
    }
    assert.equal(t("en", "work.walkInTitle"), "Register walk-in visitor");
    assert.match(t("mr", "work.walkInTitle"), /वॉक-इन|पाहुणा/);
    assert.match(t("hi", "work.walkInTitle"), /वॉक-इन|आगंतुक/);
  });
});
