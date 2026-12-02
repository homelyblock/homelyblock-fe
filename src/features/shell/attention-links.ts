import type { SocietyNavKey } from "./nav-items";

/** Attention-backed modules that may deep-link via `?status=`. */
export type AttentionModuleKey =
  | "complaints"
  | "members"
  | "visitors"
  | "notices"
  | "billing";

export type AttentionLinkSource = "nav" | "dashboard";

/**
 * Existing list `status` values already accepted by module UIs / APIs.
 * Returns null when no single supported filter matches the attention meaning.
 */
export function attentionStatusFilter(
  key: AttentionModuleKey,
  options: { canManage: boolean; source: AttentionLinkSource },
): string | null {
  switch (key) {
    case "visitors":
      // Admin + resident attention both count PENDING visitors.
      return "PENDING";
    case "members":
      // Admin attention = INVITED memberships; residents never see members.
      return options.canManage ? "INVITED" : null;
    case "billing":
      // Admin attention = OVERDUE bills. Resident unpaid spans multiple statuses.
      return options.canManage ? "OVERDUE" : null;
    case "complaints":
      // Resident nav/attention API counts RESOLVED (awaiting close confirmation).
      // Admin open queue and resident dashboard open/in-progress are multi-status.
      if (!options.canManage && options.source === "nav") return "RESOLVED";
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
  options: { canManage: boolean },
): string {
  const base = societyModulePath(societyId, key);
  const status = attentionStatusFilter(key, {
    canManage: options.canManage,
    source: "dashboard",
  });
  return withStatusQuery(base, status);
}

/**
 * Nav badge destination: apply filter only when there is an attention count.
 * Zero-count (or non-attention) keys keep the plain module root.
 */
export function societyNavAttentionHref(
  societyId: string,
  key: SocietyNavKey,
  options: {
    canManage: boolean;
    attentionCount: number;
    baseHref: string;
  },
): string {
  if (options.attentionCount <= 0) return options.baseHref;
  if (!isAttentionModuleKey(key)) return options.baseHref;
  const status = attentionStatusFilter(key, {
    canManage: options.canManage,
    source: "nav",
  });
  return withStatusQuery(options.baseHref, status);
}

function isAttentionModuleKey(key: SocietyNavKey): key is AttentionModuleKey {
  return (
    key === "complaints" ||
    key === "members" ||
    key === "visitors" ||
    key === "notices" ||
    key === "billing"
  );
}
