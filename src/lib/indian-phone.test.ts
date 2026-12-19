import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  INDIAN_MOBILE_PATTERN,
  clampIndianMobileInput,
  formatIndianPhone,
  isIndianMobile,
  isRejectedIndianMobilePaste,
  localIndianMobile,
} from "./indian-phone.ts";

describe("indian mobile input", () => {
  it("keeps only 10 digits and ignores extra keystrokes", () => {
    assert.equal(clampIndianMobileInput("9876543210"), "9876543210");
    assert.equal(clampIndianMobileInput("98765432109"), "9876543210");
    assert.equal(clampIndianMobileInput("98a76-543210"), "9876543210");
  });

  it("rejects pasted country-code numbers instead of rewriting them", () => {
    assert.equal(isRejectedIndianMobilePaste("+919922328647"), true);
    assert.equal(isRejectedIndianMobilePaste("919922328647"), true);
    assert.equal(isRejectedIndianMobilePaste("9922328647"), false);
    assert.equal(INDIAN_MOBILE_PATTERN.test("+919922328647"), false);
  });

  it("accepts a 10-digit Indian mobile and rejects short or landline-style values", () => {
    assert.equal(isIndianMobile("9922328647"), true);
    assert.equal(isIndianMobile("1234567890"), false);
    assert.equal(isIndianMobile("992232864"), false);
  });

  it("shows stored +91 numbers as local digits in forms", () => {
    assert.equal(localIndianMobile("+919876543210"), "9876543210");
    assert.equal(formatIndianPhone("+919876543210"), "+91 98765 43210");
  });
});
