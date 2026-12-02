"use client";

import { SocietyDetailView } from "@/features/societies/components/society-detail";
import { useI18n } from "@/i18n/provider";
import { AdminDashboardPanel } from "./admin-dashboard";
import { ResidentDashboardPanel } from "./resident-dashboard";

type SocietyDashboardProps = {
  societyId: string;
  mode: "admin" | "resident" | "profile";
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
      <div className="space-y-10">
        <AdminDashboardPanel societyId={societyId} />
        <details className="rounded-xl border border-border bg-card px-4 py-3">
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

  if (mode === "resident") {
    return <ResidentDashboardPanel societyId={societyId} />;
  }

  return <SocietyDetailView societyId={societyId} canEdit={canEditProfile} />;
}
