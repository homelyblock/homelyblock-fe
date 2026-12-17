import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";
import {
  canGateSociety,
  canManageSociety,
} from "@/features/shell/society-access";
import { fetchMe } from "@/features/societies/api";
import { RegularAccessForm } from "@/features/visitors/components/regular-access-form";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function NewRegularAccessPage({ params }: PageProps) {
  if (!getSupabasePublicConfig()) redirect("/sign-in");
  const token = await getServerAccessToken();
  if (!token) redirect("/sign-in");

  const { societyId } = await params;
  let defaultUnitId: string | null = null;
  let allowUnitPicker = false;
  try {
    const me = await fetchMe(token);
    const membership = me.memberships.find(
      (m) => m.societyId === societyId && m.status === "ACTIVE",
    );
    defaultUnitId = membership?.primaryUnitId ?? null;
    allowUnitPicker =
      canManageSociety(me, societyId) || canGateSociety(me, societyId);
    // Residents must use their primary flat; without one they cannot pick units.
    if (!defaultUnitId && !allowUnitPicker) {
      redirect(`/societies/${societyId}/visitors/regular`);
    }
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <RegularAccessForm
      societyId={societyId}
      defaultUnitId={defaultUnitId}
      allowUnitPicker={allowUnitPicker}
    />
  );
}
