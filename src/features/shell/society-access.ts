import type { MeResponse } from "@/features/societies/types";

function activeMembership(me: MeResponse, societyId: string) {
  return me.memberships.find(
    (membership) =>
      membership.societyId === societyId && membership.status === "ACTIVE",
  );
}

export function canManageSociety(me: MeResponse, societyId: string): boolean {
  if (me.platformRole === "PLATFORM_OWNER") return true;
  const membership = activeMembership(me, societyId);
  return membership?.role === "SOCIETY_ADMIN";
}

/** ACTIVE membership of any society role, including security guard. */
export function hasActiveSocietyMembership(
  me: MeResponse,
  societyId: string,
): boolean {
  return Boolean(activeMembership(me, societyId));
}

/**
 * Enter the society workspace shell.
 * Platform owners and ACTIVE admin / resident / security guard.
 */
export function canAccessSocietyWorkspace(
  me: MeResponse,
  societyId: string,
): boolean {
  if (me.platformRole === "PLATFORM_OWNER") return true;
  return hasActiveSocietyMembership(me, societyId);
}

/**
 * Community modules: notices, billing, complaints, services.
 * Security guards are excluded. Platform owners are included.
 * Matches backend assertCanViewSociety / SOCIETY_COMMUNITY_ROLES (+ PO).
 */
export function canAccessCommunityModules(
  me: MeResponse,
  societyId: string,
): boolean {
  if (me.platformRole === "PLATFORM_OWNER") return true;
  const membership = activeMembership(me, societyId);
  return (
    membership?.role === "SOCIETY_ADMIN" ||
    membership?.role === "RESIDENT_USER"
  );
}

/**
 * Alias kept for older imports. Same as canAccessCommunityModules
 * (community entitlement — not workspace/gate shell entry).
 */
export function canViewSociety(me: MeResponse, societyId: string): boolean {
  return canAccessCommunityModules(me, societyId);
}

/**
 * Own “My household” roster: requires an ACTIVE admin/resident membership
 * in this society. Platform owners without such a membership are excluded.
 */
export function canAccessOwnHousehold(
  me: MeResponse,
  societyId: string,
): boolean {
  const membership = activeMembership(me, societyId);
  return (
    membership?.role === "SOCIETY_ADMIN" ||
    membership?.role === "RESIDENT_USER"
  );
}

export function ownHouseholdAccessRedirect(
  me: MeResponse,
  societyId: string,
): string | null {
  if (canAccessOwnHousehold(me, societyId)) return null;
  return "/forbidden";
}

/**
 * Gate operations: society-wide visitors, walk-in, check-in/out.
 * Admins and security guards (and platform owners).
 */
export function canGateSociety(me: MeResponse, societyId: string): boolean {
  if (me.platformRole === "PLATFORM_OWNER") return true;
  const membership = activeMembership(me, societyId);
  return (
    membership?.role === "SOCIETY_ADMIN" ||
    membership?.role === "SECURITY_GUARD"
  );
}

export function isSecurityGuardInSociety(
  me: MeResponse,
  societyId: string,
): boolean {
  const membership = activeMembership(me, societyId);
  return membership?.role === "SECURITY_GUARD";
}

/**
 * Where to send someone who opened an admin directory directly.
 * Anyone who cannot administer the society sees the forbidden page.
 */
export function directoryAccessRedirect(
  me: MeResponse,
  societyId: string,
): string | null {
  if (canManageSociety(me, societyId)) return null;
  return "/forbidden";
}

/**
 * Where to send someone who opened a community module (billing, notices, …)
 * without community entitlement.
 */
export function communityModuleAccessRedirect(
  me: MeResponse,
  societyId: string,
): string | null {
  if (canAccessCommunityModules(me, societyId)) return null;
  return "/forbidden";
}
