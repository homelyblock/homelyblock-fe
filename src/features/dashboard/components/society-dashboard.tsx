"use client";

import { SocietyDetailView } from "@/features/societies/components/society-detail";
import { useI18n } from "@/i18n/provider";
import { AdminDashboardPanel } from "./admin-dashboard";
import { GuardDashboardPanel } from "./guard-dashboard";
import { MobileCollapsible } from "./mobile-collapsible";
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
  const { t } = useI18n();

  if (mode === "admin") {
    return (
      <div className="page-shell">
        <AdminDashboardPanel societyId={societyId} />
        <MobileCollapsible summary={t("dashboard.societyProfileSettings")}>
          <SocietyDetailView societyId={societyId} canEdit={canEditProfile} />
        </MobileCollapsible>
      </div>
    );
  }

  if (mode === "guard") {
    return <GuardDashboardPanel societyId={societyId} />;
  }

  if (mode === "resident") {
    return <ResidentDashboardPanel societyId={societyId} />;
  }

  return <SocietyDetailView societyId={societyId} canEdit={canEditProfile} />;
}
