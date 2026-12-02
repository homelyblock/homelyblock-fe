import type { LucideIcon } from "lucide-react";
import {
  Building2,
  FilePlus2,
  House,
  IdCard,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  Users,
} from "lucide-react";
import type { DashboardActivityItem } from "./types";

export function activityHref(
  societyId: string,
  item: DashboardActivityItem,
): string | null {
  const hint = item.hrefHint;
  if (!hint) return null;
  if (hint.startsWith("notice:")) {
    return `/societies/${societyId}/notices/${hint.slice("notice:".length)}`;
  }
  if (hint.startsWith("complaint:")) {
    return `/societies/${societyId}/complaints/${hint.slice("complaint:".length)}`;
  }
  if (hint.startsWith("visitor:")) {
    return `/societies/${societyId}/visitors/${hint.slice("visitor:".length)}`;
  }
  if (hint.startsWith("bill:")) {
    return `/societies/${societyId}/billing/bills/${hint.slice("bill:".length)}`;
  }
  if (hint === "billing") return `/societies/${societyId}/billing`;
  if (hint === "members") return `/societies/${societyId}/members`;
  return null;
}

export type QuickActionLink = {
  href: (id: string) => string;
  label: string;
  icon: LucideIcon;
};

export const RESIDENT_ACTION_LINKS: Record<string, QuickActionLink> = {
  create_expected_visitor: {
    href: (id) => `/societies/${id}/visitors/expected`,
    label: "Create expected visitor",
    icon: IdCard,
  },
  submit_complaint: {
    href: (id) => `/societies/${id}/complaints/new`,
    label: "Submit complaint",
    icon: MessageSquareWarning,
  },
  view_notices: {
    href: (id) => `/societies/${id}/notices`,
    label: "View notices",
    icon: Megaphone,
  },
  view_bills: {
    href: (id) => `/societies/${id}/billing`,
    label: "View maintenance bills",
    icon: Receipt,
  },
  manage_household: {
    href: (id) => `/societies/${id}/household`,
    label: "Manage household",
    icon: House,
  },
};

export const ADMIN_ACTION_LINKS: Record<string, QuickActionLink> = {
  add_resident: {
    href: (id) => `/societies/${id}/members`,
    label: "Add resident",
    icon: Users,
  },
  add_building_unit: {
    href: (id) => `/societies/${id}/buildings`,
    label: "Add building / unit",
    icon: Building2,
  },
  create_notice: {
    href: (id) => `/societies/${id}/notices/new`,
    label: "Create notice",
    icon: Megaphone,
  },
  generate_bills: {
    href: (id) => `/societies/${id}/billing/generate`,
    label: "Generate maintenance bills",
    icon: FilePlus2,
  },
  view_complaints: {
    href: (id) => `/societies/${id}/complaints`,
    label: "View complaints",
    icon: MessageSquareWarning,
  },
  view_visitors: {
    href: (id) => `/societies/${id}/visitors`,
    label: "View visitors",
    icon: IdCard,
  },
};

export function formatMoney(value: string): string {
  return `₹${value}`;
}
