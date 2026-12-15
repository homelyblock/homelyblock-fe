import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";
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
  try {
    const me = await fetchMe(token);
    const membership = me.memberships.find((m) => m.societyId === societyId);
    defaultUnitId = membership?.primaryUnitId ?? null;
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <RegularAccessForm societyId={societyId} defaultUnitId={defaultUnitId} />
  );
}
