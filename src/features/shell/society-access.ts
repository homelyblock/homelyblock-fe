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

/** @deprecated Prefer canAccessSocietyWorkspace — same meaning for shell entry. */
export function canViewSociety(me: MeResponse, societyId: string): boolean {
  return canAccessSocietyWorkspace(me, societyId);
}

/**
 * Community modules: notices, billing, complaints, services, household.
 * Security guards are excluded.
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
 * Active residents/guards return to their society overview. Everyone else
 * who cannot administer the society goes to the forbidden page.
 */
export function directoryAccessRedirect(
  me: MeResponse,
  societyId: string,
): string | null {
  if (canManageSociety(me, societyId)) return null;
  if (canAccessSocietyWorkspace(me, societyId)) return `/societies/${societyId}`;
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
  if (canAccessSocietyWorkspace(me, societyId)) return `/societies/${societyId}`;
  return "/forbidden";
}
