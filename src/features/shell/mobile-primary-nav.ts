import type { SocietyNavKey, SocietyNavOptions } from "./nav-items.ts";
import { visibleSocietyNav } from "./nav-items.ts";

/**
 * Society shell audiences for mobile primary tabs.
 * `security` is selected for active gate operators who lack community access
 * (security guards). Admins keep the manager audience.
 */
export const SOCIETY_NAV_AUDIENCES = [
  "resident",
  "manager",
  "security",
] as const;

export type SocietyNavAudience = (typeof SOCIETY_NAV_AUDIENCES)[number];

type MobileNavOptions = SocietyNavOptions & {
  audience?: SocietyNavAudience;
};

/**
 * Role-aware primary bottom-tab destinations (max 4 + More).
 * Keys must exist in SOCIETY_NAV_ITEMS; visibility still goes through
 * `visibleSocietyNav` / adminOnly so unauthorized modules never appear.
 */
export const MOBILE_PRIMARY_TABS_BY_AUDIENCE = {
  resident: ["overview", "notices", "billing", "complaints"],
  manager: ["overview", "members", "billing", "units"],
  security: ["overview", "visitors"],
} as const satisfies Record<SocietyNavAudience, readonly SocietyNavKey[]>;

export type MobilePrimaryTabKey =
  (typeof MOBILE_PRIMARY_TABS_BY_AUDIENCE)[SocietyNavAudience][number];

/** @deprecated Prefer audience-specific lists; kept for broad “any primary key” checks. */
export const MOBILE_PRIMARY_TAB_KEYS = [
  ...new Set<SocietyNavKey>([
    ...MOBILE_PRIMARY_TABS_BY_AUDIENCE.resident,
    ...MOBILE_PRIMARY_TABS_BY_AUDIENCE.manager,
    ...MOBILE_PRIMARY_TABS_BY_AUDIENCE.security,
  ]),
] as MobilePrimaryTabKey[];

/**
 * Map capabilities to a nav audience.
 * Platform owners / admins → manager. Gate-only (security guard) → security.
 * Everyone else with workspace access → resident.
 */
export function resolveSocietyNavAudience(
  canManage: boolean,
  options?: Pick<
    SocietyNavOptions,
    "canGate" | "canAccessCommunityModules"
  >,
): SocietyNavAudience {
  if (canManage) return "manager";
  if (options?.canGate && options.canAccessCommunityModules === false) {
    return "security";
  }
  return "resident";
}

export function mobilePrimaryTabKeysForAudience(
  audience: SocietyNavAudience,
): readonly SocietyNavKey[] {
  return MOBILE_PRIMARY_TABS_BY_AUDIENCE[audience];
}

export function mobilePrimaryTabs(
  canManage: boolean,
  options?: MobileNavOptions,
) {
  const audience =
    options?.audience ?? resolveSocietyNavAudience(canManage, options);
  const preferred = mobilePrimaryTabKeysForAudience(audience);
  const visible = new Set(
    visibleSocietyNav(canManage, options).map((item) => item.key),
  );
  return preferred.filter((key) => visible.has(key));
}

export function isMobilePrimaryTab(
  key: SocietyNavKey,
  canManage: boolean,
  options?: MobileNavOptions,
): boolean {
  return mobilePrimaryTabs(canManage, options).includes(key);
}

/** Nav keys that live behind the More sheet on phone. */
export function mobileMoreNav(
  canManage: boolean,
  options?: MobileNavOptions,
) {
  const primary = new Set(mobilePrimaryTabs(canManage, options));
  return visibleSocietyNav(canManage, options).filter(
    (item) => !primary.has(item.key),
  );
}

/** True when primary and More sets are disjoint and cover visible nav. */
export function assertMobileNavPartition(
  canManage: boolean,
  options?: MobileNavOptions,
) {
  const visible = visibleSocietyNav(canManage, options).map((item) => item.key);
  const primary = mobilePrimaryTabs(canManage, options);
  const more = mobileMoreNav(canManage, options).map((item) => item.key);
  const primarySet = new Set(primary);
  for (const key of more) {
    if (primarySet.has(key)) return false;
  }
  const combined = new Set([...primary, ...more]);
  return (
    visible.length === combined.size &&
    visible.every((key) => combined.has(key))
  );
}
