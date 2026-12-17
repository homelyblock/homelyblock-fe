import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MeResponse } from "../societies/types.ts";
import {
  canAccessCommunityModules,
  canAccessOwnHousehold,
  canAccessSocietyWorkspace,
  canGateSociety,
  canManageSociety,
  canViewSociety,
  communityModuleAccessRedirect,
  directoryAccessRedirect,
  isSecurityGuardInSociety,
  ownHouseholdAccessRedirect,
} from "./society-access.ts";

const societyId = "11111111-1111-4111-8111-111111111111";

function account(
  overrides: Partial<MeResponse> &
    Pick<MeResponse, "memberships" | "platformRole">,
): MeResponse {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    email: "person@example.com",
    displayName: "Person",
    ...overrides,
  };
}

const guard = account({
  platformRole: null,
  memberships: [
    {
      id: "m1",
      role: "SECURITY_GUARD",
      status: "ACTIVE",
      societyId,
    },
  ],
});

describe("directoryAccessRedirect", () => {
  it("lets an active society admin open the directory", () => {
    const destination = directoryAccessRedirect(
      account({
        platformRole: null,
        memberships: [
          {
            id: "m1",
            role: "SOCIETY_ADMIN",
            status: "ACTIVE",
            societyId,
          },
        ],
      }),
      societyId,
    );
    assert.equal(destination, null);
  });

  it("lets a platform owner open the directory", () => {
    const destination = directoryAccessRedirect(
      account({ platformRole: "PLATFORM_OWNER", memberships: [] }),
      societyId,
    );
    assert.equal(destination, null);
  });

  it("sends an active resident to the forbidden page", () => {
    const destination = directoryAccessRedirect(
      account({
        platformRole: null,
        memberships: [
          {
            id: "m1",
            role: "RESIDENT_USER",
            status: "ACTIVE",
            societyId,
          },
        ],
      }),
      societyId,
    );
    assert.equal(destination, "/forbidden");
  });

  it("sends an active security guard to the forbidden page", () => {
    assert.equal(directoryAccessRedirect(guard, societyId), "/forbidden");
  });

  it("rejects invited, suspended, and other-society memberships", () => {
    for (const status of ["INVITED", "SUSPENDED", "REMOVED"]) {
      const destination = directoryAccessRedirect(
        account({
          platformRole: null,
          memberships: [
            {
              id: "m1",
              role: "SOCIETY_ADMIN",
              status,
              societyId,
            },
          ],
        }),
        societyId,
      );
      assert.equal(destination, "/forbidden");
    }

    const otherSociety = directoryAccessRedirect(
      account({
        platformRole: null,
        memberships: [
          {
            id: "m1",
            role: "SOCIETY_ADMIN",
            status: "ACTIVE",
            societyId: "33333333-3333-4333-8333-333333333333",
          },
        ],
      }),
      societyId,
    );
    assert.equal(otherSociety, "/forbidden");
  });
});

describe("security guard capabilities", () => {
  it("allows workspace and gate, denies manage and community", () => {
    assert.equal(canAccessSocietyWorkspace(guard, societyId), true);
    assert.equal(canGateSociety(guard, societyId), true);
    assert.equal(isSecurityGuardInSociety(guard, societyId), true);
    assert.equal(canManageSociety(guard, societyId), false);
    assert.equal(canAccessCommunityModules(guard, societyId), false);
    assert.equal(canViewSociety(guard, societyId), false);
    assert.equal(canAccessOwnHousehold(guard, societyId), false);
    assert.equal(
      communityModuleAccessRedirect(guard, societyId),
      "/forbidden",
    );
    assert.equal(ownHouseholdAccessRedirect(guard, societyId), "/forbidden");
  });

  it("hides My household for platform owners without a membership", () => {
    const owner = account({ platformRole: "PLATFORM_OWNER", memberships: [] });
    assert.equal(canAccessCommunityModules(owner, societyId), true);
    assert.equal(canAccessOwnHousehold(owner, societyId), false);
    assert.equal(ownHouseholdAccessRedirect(owner, societyId), "/forbidden");
  });

  it("allows My household for an active resident membership", () => {
    const resident = account({
      platformRole: null,
      memberships: [
        {
          id: "m1",
          role: "RESIDENT_USER",
          status: "ACTIVE",
          societyId,
        },
      ],
    });
    assert.equal(canAccessOwnHousehold(resident, societyId), true);
    assert.equal(ownHouseholdAccessRedirect(resident, societyId), null);
  });

  it("denies suspended guards every society capability", () => {
    const suspended = account({
      platformRole: null,
      memberships: [
        {
          id: "m1",
          role: "SECURITY_GUARD",
          status: "SUSPENDED",
          societyId,
        },
      ],
    });
    assert.equal(canAccessSocietyWorkspace(suspended, societyId), false);
    assert.equal(canGateSociety(suspended, societyId), false);
    assert.equal(canAccessCommunityModules(suspended, societyId), false);
    assert.equal(directoryAccessRedirect(suspended, societyId), "/forbidden");
  });

  it("does not grant another society's capabilities", () => {
    const other = "33333333-3333-4333-8333-333333333333";
    assert.equal(canAccessSocietyWorkspace(guard, other), false);
    assert.equal(canGateSociety(guard, other), false);
  });
});
