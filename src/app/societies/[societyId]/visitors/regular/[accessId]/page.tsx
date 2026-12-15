import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";
import {
  canGateSociety,
  canManageSociety,
} from "@/features/shell/society-access";
import { fetchMe } from "@/features/societies/api";
import { RegularAccessDetail } from "@/features/visitors/components/regular-access-detail";

type PageProps = {
  params: Promise<{ societyId: string; accessId: string }>;
};

export const instant = false;

export default async function RegularAccessDetailPage({ params }: PageProps) {
  if (!getSupabasePublicConfig()) redirect("/sign-in");
  const token = await getServerAccessToken();
  if (!token) redirect("/sign-in");

  const { societyId, accessId } = await params;
  let canManage = false;
  let canGate = false;
  let residentUnitId: string | null = null;
  try {
    const me = await fetchMe(token);
    canManage = canManageSociety(me, societyId);
    canGate = canGateSociety(me, societyId);
    const membership = me.memberships.find((m) => m.societyId === societyId);
    residentUnitId = membership?.primaryUnitId ?? null;
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <RegularAccessDetail
      societyId={societyId}
      accessId={accessId}
      canManage={canManage}
      canGate={canGate}
      residentUnitId={residentUnitId}
    />
  );
}
