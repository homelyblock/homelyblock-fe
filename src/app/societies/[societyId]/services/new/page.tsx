import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import { getServerAccessToken } from "@/features/auth/server-session";
import { ServiceForm } from "@/features/services/components/service-form";
import { fetchMe } from "@/features/societies/api";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function NewServicePage({ params }: PageProps) {
  if (!getSupabasePublicConfig()) redirect("/sign-in");
  const token = await getServerAccessToken();
  if (!token) redirect("/sign-in");

  const { societyId } = await params;
  let canManage = false;
  try {
    const me = await fetchMe(token);
    canManage =
      me.platformRole === "PLATFORM_OWNER" ||
      me.memberships.some(
        (membership) =>
          membership.societyId === societyId &&
          membership.role === "SOCIETY_ADMIN" &&
          membership.status === "ACTIVE",
      );
    if (!canManage) redirect(`/societies/${societyId}/services`);
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/services`}
        labelKey="nav.services"
        title="Add provider"
      />
      <ServiceForm key={`create-${societyId}`} societyId={societyId} />
    </div>
  );
}
