import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { SocietyBottomTabs } from "@/components/layout/society-bottom-tabs";
import { SocietySidebar } from "@/components/layout/society-sidebar";
import {
  canAccessCommunityModules,
  canAccessOwnHousehold,
  canAccessSocietyWorkspace,
  canGateSociety,
  canManageSociety,
  loadCurrentSession,
} from "@/features/shell/access";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { fetchSociety } from "@/features/societies/api";
import type { MembershipRole } from "@/features/societies/types";

type SocietyViewerRole = MembershipRole | "PLATFORM_OWNER";

export const instant = false;

type SocietyLayoutProps = {
  children: ReactNode;
  params: Promise<{ societyId: string }>;
};

export default async function SocietyLayout({
  children,
  params,
}: SocietyLayoutProps) {
  const { societyId } = await params;
  const { token, me } = await loadCurrentSession();

  if (!canAccessSocietyWorkspace(me, societyId)) {
    redirect("/forbidden");
  }

  let societyName = "Society";
  let membershipRole: SocietyViewerRole | null = null;
  try {
    const society = await fetchSociety(token, societyId);
    societyName = society.name;
    const membership = me.memberships.find(
      (item) => item.societyId === societyId && item.status === "ACTIVE",
    );
    membershipRole =
      society.membershipRole ??
      membership?.role ??
      (me.platformRole === "PLATFORM_OWNER" ? "PLATFORM_OWNER" : null);
  } catch (error) {
    redirectForLoadFailure(error);
  }

  const canManage = canManageSociety(me, societyId);
  const community = canAccessCommunityModules(me, societyId);
  const canGate = canGateSociety(me, societyId);
  const includeHousehold = canAccessOwnHousehold(me, societyId);

  return (
    <>
      <div className="flex w-full flex-col md:min-h-[calc(100vh-3.5rem)] md:flex-row">
        {/* Desktop / website: persistent sidebar. Phone / PWA: bottom tabs + More sheet. */}
        <SocietySidebar
          societyId={societyId}
          societyName={societyName}
          membershipRole={membershipRole}
          canManage={canManage}
          includeHousehold={includeHousehold}
          canAccessCommunityModules={community}
          canGate={canGate}
        />
        <div className="motion-rise min-w-0 flex-1 px-4 py-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 md:pb-6 lg:px-10">
          <div className="w-full">{children}</div>
        </div>
      </div>
      <SocietyBottomTabs
        societyId={societyId}
        canManage={canManage}
        includeHousehold={includeHousehold}
        canAccessCommunityModules={community}
        canGate={canGate}
      />
    </>
  );
}
