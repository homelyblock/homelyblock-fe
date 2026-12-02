import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkboxClassName,
  checkboxFieldClassName,
  primaryActionClassName,
  quickActionClassName,
  secondaryActionClassName,
} from "./control.ts";

describe("mobile touch control classes", () => {
  it("keeps primary and secondary actions at 44px on phones with denser md+", () => {
    assert.match(primaryActionClassName, /\bh-11\b/);
    assert.match(primaryActionClassName, /\bmin-h-11\b/);
    assert.match(primaryActionClassName, /\bmd:h-9\b/);
    assert.match(secondaryActionClassName, /\bh-11\b/);
    assert.match(secondaryActionClassName, /\bmd:h-9\b/);
  });

  it("enlarges quick actions on phones without forcing desktop chip height", () => {
    assert.match(quickActionClassName, /\bmin-h-11\b/);
    assert.match(quickActionClassName, /\bmd:min-h-0\b/);
  });

  it("gives checkboxes a larger phone hit area and labeled field row", () => {
    assert.match(checkboxClassName, /\bsize-5\b/);
    assert.match(checkboxClassName, /\bmd:size-4\b/);
    assert.match(checkboxFieldClassName, /\bmin-h-11\b/);
  });
});
