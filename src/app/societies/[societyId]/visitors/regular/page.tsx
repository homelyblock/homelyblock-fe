import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";
import {
  canGateSociety,
  canManageSociety,
} from "@/features/shell/society-access";
import { fetchMe } from "@/features/societies/api";
import { RegularAccessList } from "@/features/visitors/components/regular-access-list";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function RegularVisitorsPage({ params }: PageProps) {
  if (!getSupabasePublicConfig()) redirect("/sign-in");
  const token = await getServerAccessToken();
  if (!token) redirect("/sign-in");

  const { societyId } = await params;
  let canManage = false;
  let canGate = false;
  let hasPrimaryUnit = false;
  try {
    const me = await fetchMe(token);
    canManage = canManageSociety(me, societyId);
    canGate = canGateSociety(me, societyId);
    const membership = me.memberships.find(
      (item) => item.societyId === societyId && item.status === "ACTIVE",
    );
    hasPrimaryUnit = Boolean(membership?.primaryUnitId);
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <RegularAccessList
      societyId={societyId}
      canManage={canManage}
      canGate={canGate}
      hasPrimaryUnit={hasPrimaryUnit}
    />
  );
}
