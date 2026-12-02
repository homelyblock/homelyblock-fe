import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { signUpSchema } from "../auth/schemas.ts";
import {
  createMembershipSchema,
  updateGuardMembershipSchema,
  updateMembershipSchema,
} from "./schemas.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function read(relativePath: string) {
  return readFileSync(join(root, relativePath), "utf8");
}

describe("SECURITY_GUARD invitation (Phase 2B.1 Batch B)", () => {
  it("types invite SECURITY_GUARD without ordinary edit assignability", () => {
    const types = read("features/society-structure/types.ts");
    assert.match(types, /SECURITY_GUARD/);
    assert.match(
      types,
      /AssignableMembershipRole = "SOCIETY_ADMIN" \| "RESIDENT_USER"/,
    );
    assert.match(types, /AdminInvitableMembershipRole/);
    assert.match(
      types,
      /CreateMembershipInput[\s\S]*AdminInvitableMembershipRole/,
    );
    assert.match(
      types,
      /UpdateMembershipInput[\s\S]*role\?: AssignableMembershipRole/,
    );
  });

  it("members panel gates SECURITY_GUARD invite behind the public flag", () => {
    const panel = read(
      "features/society-structure/components/members-panel.tsx",
    );
    assert.match(panel, /securityGuardInvitationsEnabled/);
    assert.match(panel, /guardInvitesEnabled/);
    assert.match(panel, /option value="SECURITY_GUARD"/);
    assert.match(panel, /directory\.securityGuardHint/);
    assert.match(panel, /directory\.securityGuardRoleLocked/);
    assert.match(panel, /directory\.securityGuardNoUnit/);
    assert.match(panel, /updateGuardMembershipSchema/);
    assert.doesNotMatch(
      panel,
      /edit-member-role[\s\S]*option value="SECURITY_GUARD"/,
    );
  });

  it("invite schema accepts guard without unit and rejects guard with unit", () => {
    const userId = "22222222-2222-4222-8222-222222222222";
    const ok = createMembershipSchema.safeParse({
      userId,
      role: "SECURITY_GUARD",
      status: "INVITED",
      primaryUnitId: "",
    });
    assert.equal(ok.success, true);

    const withUnit = createMembershipSchema.safeParse({
      userId,
      role: "SECURITY_GUARD",
      status: "INVITED",
      primaryUnitId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    });
    assert.equal(withUnit.success, false);

    const resident = createMembershipSchema.safeParse({
      userId,
      role: "RESIDENT_USER",
      status: "INVITED",
    });
    assert.equal(resident.success, true);
  });

  it("edit schemas keep SECURITY_GUARD out of ordinary role conversion", () => {
    const ordinary = updateMembershipSchema.safeParse({
      role: "SECURITY_GUARD",
      status: "ACTIVE",
      primaryUnitId: "",
    });
    assert.equal(ordinary.success, false);

    const guardStatus = updateGuardMembershipSchema.safeParse({
      status: "ACTIVE",
    });
    assert.equal(guardStatus.success, true);
  });

  it("rejects SECURITY_GUARD as a public signup account type", () => {
    const result = signUpSchema.safeParse({
      fullName: "Gate Staff",
      email: "guard@example.com",
      password: "long-enough",
      confirmPassword: "long-enough",
      accountType: "SECURITY_GUARD",
    });
    assert.equal(result.success, false);
  });

  it("members page remains behind directory admin access redirect", () => {
    const page = read("app/societies/[societyId]/members/page.tsx");
    assert.match(page, /directoryAccessRedirect/);
    assert.match(page, /canManage/);
  });
});
