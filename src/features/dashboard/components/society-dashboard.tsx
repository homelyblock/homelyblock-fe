"use client";

import { SocietyDetailView } from "@/features/societies/components/society-detail";
import { AdminDashboardPanel } from "./admin-dashboard";
import { GuardDashboardPanel } from "./guard-dashboard";
import { ResidentDashboardPanel } from "./resident-dashboard";

type SocietyDashboardProps = {
  societyId: string;
  mode: "admin" | "resident" | "guard" | "profile";
  canEditProfile: boolean;
};

export function SocietyDashboard({
  societyId,
  mode,
  canEditProfile,
}: SocietyDashboardProps) {
  if (mode === "admin") {
    return <AdminDashboardPanel societyId={societyId} />;
  }

  if (mode === "guard") {
    return <GuardDashboardPanel societyId={societyId} />;
  }

  if (mode === "resident") {
    return <ResidentDashboardPanel societyId={societyId} />;
  }

  return <SocietyDetailView societyId={societyId} canEdit={canEditProfile} />;
}
