"use client";

import { SocietyDetailView } from "@/features/societies/components/society-detail";
import { useI18n } from "@/i18n/provider";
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
  const { t } = useI18n();

  if (mode === "admin") {
    return (
      <div className="page-shell">
        <AdminDashboardPanel societyId={societyId} />
        <details className="surface-card px-4 py-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            {t("dashboard.societyProfileSettings")}
          </summary>
          <div className="mt-4">
            <SocietyDetailView societyId={societyId} canEdit={canEditProfile} />
          </div>
        </details>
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
