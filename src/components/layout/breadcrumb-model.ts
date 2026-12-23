const LABEL_KEYS: Record<string, string> = {
  societies: "nav.societies",
  themes: "nav.themes",
  new: "common.new",
  edit: "common.edit",
  profile: "nav.profile",
  buildings: "nav.buildings",
  units: "nav.units",
  members: "nav.members",
  household: "nav.household",
  residents: "nav.residents",
  notices: "nav.notices",
  notifications: "notifications.title",
  visitors: "nav.visitors",
  regular: "nav.regularVisitors",
  billing: "nav.billing",
  bills: "crumb.bills",
  complaints: "nav.complaints",
  services: "nav.services",
  settings: "nav.settings",
  config: "crumb.config",
  generate: "crumb.generate",
  expected: "crumb.expected",
  "walk-in": "crumb.walkIn",
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type BreadcrumbItem = {
  href: string;
  labelKey: string;
};

function isUuid(value: string): boolean {
  return UUID.test(value);
}

export function breadcrumbItems(pathname: string): BreadcrumbItem[] {
  const parts = pathname.split("/").filter(Boolean);
  const items: BreadcrumbItem[] = [];
  let href = "";

  parts.forEach((part, index) => {
    href += `/${part}`;
    if (isUuid(part)) {
      const previous = parts[index - 1];
      const labelKey =
        previous === "societies"
          ? "common.society"
          : previous === "themes"
            ? "crumb.theme"
            : previous === "bills"
              ? "common.bill"
              : "common.details";
      items.push({ href, labelKey });
      return;
    }
    items.push({ href, labelKey: LABEL_KEYS[part] ?? part });
  });

  return items;
}
