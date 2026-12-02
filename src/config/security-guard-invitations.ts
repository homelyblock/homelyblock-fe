/**
 * UX mirror of the server SECURITY_GUARD_INVITATIONS_ENABLED flag.
 * Only the string "true" shows guard invite controls. Missing/false/invalid
 * keep the option hidden. This is not security enforcement — the API rejects
 * guard invite/activate/reissue when the server flag is off.
 */
export function securityGuardInvitationsEnabled(
  raw: string | undefined = process.env.NEXT_PUBLIC_SECURITY_GUARD_INVITATIONS_ENABLED,
): boolean {
  return raw?.trim() === "true";
}
