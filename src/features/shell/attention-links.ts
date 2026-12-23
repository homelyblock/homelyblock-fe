/** Attention-backed modules that may deep-link via `?status=`. */
export type AttentionModuleKey =
  | "complaints"
  | "members"
  | "visitors"
  | "notices"
  | "billing";

/**
 * Existing list `status` values already accepted by module UIs / APIs.
 * Returns null when no single supported filter matches the attention meaning.
 */
export type AttentionLinkOptions = {
  canManage: boolean;
  /** Gate-only operators (security guards). Admins also gate but keep PENDING. */
  canGate?: boolean;
};

export function attentionStatusFilter(
  key: AttentionModuleKey,
  options: AttentionLinkOptions,
): string | null {
  switch (key) {
    case "visitors":
      // Guard attention counts APPROVED + CHECKED_IN — no single list status.
      if (options.canGate && !options.canManage) return null;
      // Admin + resident attention both count PENDING visitors.
      return "PENDING";
    case "members":
      // Admin attention = INVITED memberships; residents never see members.
      return options.canManage ? "INVITED" : null;
    case "billing":
      // Admin attention = OVERDUE bills. Resident unpaid spans multiple statuses.
      return options.canManage ? "OVERDUE" : null;
    case "complaints":
      // Open work spans several statuses for admins and residents.
      return null;
    case "notices":
      // Unread is not a list status filter (admin filter is DRAFT/PUBLISHED/ARCHIVED).
      return null;
    default:
      return null;
  }
}

export function withStatusQuery(
  href: string,
  status: string | null | undefined,
): string {
  if (!status) return href;
  const [path, existing = ""] = href.split("?");
  const params = new URLSearchParams(existing);
  params.set("status", status);
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function societyModulePath(
  societyId: string,
  key: AttentionModuleKey,
): string {
  return `/societies/${societyId}/${key}`;
}

/** Dashboard attention card destination (filtered when supported). */
export function dashboardAttentionHref(
  societyId: string,
  key: AttentionModuleKey,
  options: { canManage: boolean; canGate?: boolean },
): string {
  const base = societyModulePath(societyId, key);
  const status = attentionStatusFilter(key, {
    canManage: options.canManage,
    canGate: options.canGate,
  });
  return withStatusQuery(base, status);
}
