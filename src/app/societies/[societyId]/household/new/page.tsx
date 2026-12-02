import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  HouseholdCreateIntro,
  HouseholdMemberForm,
} from "@/features/households/components/household-member-form";
import {
  communityModuleAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function NewHouseholdMemberPage({ params }: PageProps) {
  const { societyId } = await params;
  const { me } = await loadCurrentSession();
  const denied = communityModuleAccessRedirect(me, societyId);
  if (denied) redirect(denied);
  const membership = me.memberships.find(
    (item) => item.societyId === societyId && item.status === "ACTIVE",
  );
  if (!membership?.primaryUnitId) {
    redirect(`/societies/${societyId}/household`);
  }

  return (
    <div className="space-y-6">
      <BackLink href={`/societies/${societyId}/household`} labelKey="nav.household" />
      <div className="space-y-4">
        <HouseholdCreateIntro />
        <HouseholdMemberForm key={`create-${societyId}`} societyId={societyId} />
      </div>
    </div>
  );
}
