import { redirect } from "next/navigation";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";
import { NotificationsList } from "@/features/notifications/components/notifications-list";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { canAccessSocietyWorkspace } from "@/features/shell/society-access";
import { fetchMe } from "@/features/societies/api";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function SocietyNotificationsPage({ params }: PageProps) {
  if (!getSupabasePublicConfig()) redirect("/sign-in");
  const token = await getServerAccessToken();
  if (!token) redirect("/sign-in");

  const { societyId } = await params;
  let allowed = false;
  try {
    allowed = canAccessSocietyWorkspace(await fetchMe(token), societyId);
  } catch (error) {
    redirectForLoadFailure(error);
  }
  if (!allowed) redirect("/forbidden");

  return <NotificationsList societyId={societyId} />;
}
