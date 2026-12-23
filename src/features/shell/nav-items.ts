export const NAV_GROUPS = [
  "overview",
  "community",
  "communication",
  "operations",
  "finance",
  "settings",
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number];

export const SOCIETY_NAV_ITEMS = [
  {
    key: "overview",
    href: (id: string) => `/societies/${id}`,
    label: "Home",
    adminOnly: false,
    communityOnly: false,
    gateAccessible: false,
    group: "overview",
  },
  {
    key: "buildings",
    href: (id: string) => `/societies/${id}/buildings`,
    label: "Buildings",
    adminOnly: true,
    communityOnly: false,
    gateAccessible: false,
    group: "community",
  },
  {
    key: "units",
    href: (id: string) => `/societies/${id}/units`,
    label: "Flats",
    adminOnly: true,
    communityOnly: false,
    gateAccessible: false,
    group: "community",
  },
  {
    key: "members",
    href: (id: string) => `/societies/${id}/members`,
    label: "Memberships",
    adminOnly: true,
    communityOnly: false,
    gateAccessible: false,
    group: "community",
  },
  {
    key: "household",
    href: (id: string) => `/societies/${id}/household`,
    label: "My household",
    adminOnly: false,
    communityOnly: true,
    gateAccessible: false,
    group: "community",
  },
  {
    key: "residents",
    href: (id: string) => `/societies/${id}/residents`,
    label: "Resident directory",
    adminOnly: true,
    communityOnly: false,
    gateAccessible: false,
    group: "community",
  },
  {
    key: "notices",
    href: (id: string) => `/societies/${id}/notices`,
    label: "Notices",
    adminOnly: false,
    communityOnly: true,
    gateAccessible: false,
    group: "communication",
  },
  {
    key: "visitors",
    href: (id: string) => `/societies/${id}/visitors`,
    label: "Visitors",
    adminOnly: false,
    communityOnly: false,
    gateAccessible: true,
    group: "operations",
  },
  {
    key: "regularVisitors",
    href: (id: string) => `/societies/${id}/visitors/regular`,
    label: "Regular visitors",
    adminOnly: false,
    communityOnly: false,
    gateAccessible: true,
    group: "operations",
  },
  {
    key: "billing",
    href: (id: string) => `/societies/${id}/billing`,
    label: "Maintenance bills",
    adminOnly: false,
    communityOnly: true,
    gateAccessible: false,
    group: "finance",
  },
  {
    key: "complaints",
    href: (id: string) => `/societies/${id}/complaints`,
    label: "Complaints",
    adminOnly: false,
    communityOnly: true,
    gateAccessible: false,
    group: "operations",
  },
  {
    key: "services",
    href: (id: string) => `/societies/${id}/services`,
    label: "Service directory",
    adminOnly: false,
    communityOnly: true,
    gateAccessible: false,
    group: "operations",
  },
  {
    key: "settings",
    href: (id: string) => `/societies/${id}/settings`,
    label: "Settings",
    adminOnly: false,
    communityOnly: false,
    gateAccessible: false,
    group: "settings",
  },
] as const;

export type SocietyNavKey = (typeof SOCIETY_NAV_ITEMS)[number]["key"];

export type SocietyNavOptions = {
  includeHousehold?: boolean;
  /** Community modules for admin/resident. Defaults to true for backward compatibility. */
  canAccessCommunityModules?: boolean;
  /** Gate visitor module for admin/guard. Defaults to false unless canManage. */
  canGate?: boolean;
};

export function visibleSocietyNav(
  canManage: boolean,
  options?: SocietyNavOptions,
) {
  const includeHousehold = options?.includeHousehold !== false;
  const canAccessCommunityModules =
    options?.canAccessCommunityModules ?? true;
  const canGate = options?.canGate ?? canManage;

  return SOCIETY_NAV_ITEMS.filter((item) => {
    if (item.adminOnly && !canManage) return false;
    if (item.key === "household" && !includeHousehold) return false;
    if (item.key === "visitors" || item.key === "regularVisitors") {
      return canManage || canAccessCommunityModules || canGate;
    }
    if (item.communityOnly && !canManage && !canAccessCommunityModules) {
      return false;
    }
    return true;
  });
}

export function societyNavKey(
  pathname: string,
  societyId: string,
): SocietyNavKey {
  const base = `/societies/${societyId}`;
  if (pathname === base) return "overview";
  if (pathname.startsWith(`${base}/visitors/regular`)) {
    return "regularVisitors";
  }
  const section = pathname.slice(base.length + 1).split("/")[0];
  const match = SOCIETY_NAV_ITEMS.find((item) => item.key === section);
  return match?.key ?? "overview";
}
