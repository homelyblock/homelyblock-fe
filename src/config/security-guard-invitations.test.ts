import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { securityGuardInvitationsEnabled } from "./security-guard-invitations.ts";

describe("securityGuardInvitationsEnabled (FE UX mirror)", () => {
  it("defaults to disabled", () => {
    assert.equal(securityGuardInvitationsEnabled(undefined), false);
    assert.equal(securityGuardInvitationsEnabled(""), false);
  });

  it("disables for false and invalid values", () => {
    assert.equal(securityGuardInvitationsEnabled("false"), false);
    assert.equal(securityGuardInvitationsEnabled("1"), false);
    assert.equal(securityGuardInvitationsEnabled("TRUE"), false);
    assert.equal(securityGuardInvitationsEnabled("yes"), false);
  });

  it("enables only for explicit true", () => {
    assert.equal(securityGuardInvitationsEnabled("true"), true);
    assert.equal(securityGuardInvitationsEnabled(" true "), true);
  });
});
