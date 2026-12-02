export const NAV_GROUPS = [
  "overview",
  "community",
  "communication",
  "operations",
  "finance",
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number];

export const SOCIETY_NAV_ITEMS = [
  {
    key: "overview",
    href: (id: string) => `/societies/${id}`,
    label: "Home",
    adminOnly: false,
    group: "overview",
  },
  {
    key: "buildings",
    href: (id: string) => `/societies/${id}/buildings`,
    label: "Buildings",
    adminOnly: true,
    group: "community",
  },
  {
    key: "units",
    href: (id: string) => `/societies/${id}/units`,
    label: "Flats",
    adminOnly: true,
    group: "community",
  },
  {
    key: "members",
    href: (id: string) => `/societies/${id}/members`,
    label: "Memberships",
    adminOnly: true,
    group: "community",
  },
  {
    key: "household",
    href: (id: string) => `/societies/${id}/household`,
    label: "My household",
    adminOnly: false,
    group: "community",
  },
  {
    key: "residents",
    href: (id: string) => `/societies/${id}/residents`,
    label: "Resident directory",
    adminOnly: true,
    group: "community",
  },
  {
    key: "notices",
    href: (id: string) => `/societies/${id}/notices`,
    label: "Notices",
    adminOnly: false,
    group: "communication",
  },
  {
    key: "visitors",
    href: (id: string) => `/societies/${id}/visitors`,
    label: "Visitors",
    adminOnly: false,
    group: "operations",
  },
  {
    key: "billing",
    href: (id: string) => `/societies/${id}/billing`,
    label: "Maintenance bills",
    adminOnly: false,
    group: "finance",
  },
  {
    key: "complaints",
    href: (id: string) => `/societies/${id}/complaints`,
    label: "Complaints",
    adminOnly: false,
    group: "operations",
  },
  {
    key: "services",
    href: (id: string) => `/societies/${id}/services`,
    label: "Service directory",
    adminOnly: false,
    group: "operations",
  },
] as const;

export type SocietyNavKey = (typeof SOCIETY_NAV_ITEMS)[number]["key"];

export function visibleSocietyNav(
  canManage: boolean,
  options?: { includeHousehold?: boolean },
) {
  const includeHousehold = options?.includeHousehold !== false;
  return SOCIETY_NAV_ITEMS.filter((item) => {
    if (!canManage && item.adminOnly) return false;
    if (item.key === "household" && !includeHousehold) return false;
    return true;
  });
}

export function societyNavKey(
  pathname: string,
  societyId: string,
): SocietyNavKey {
  const base = `/societies/${societyId}`;
  if (pathname === base) return "overview";
  const section = pathname.slice(base.length + 1).split("/")[0];
  const match = SOCIETY_NAV_ITEMS.find((item) => item.key === section);
  return match?.key ?? "overview";
}
