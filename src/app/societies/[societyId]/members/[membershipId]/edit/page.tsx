import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { MembershipForm } from "@/features/society-structure/components/membership-form";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";
import { fetchMembershipById } from "@/features/society-structure/api";

type PageProps = {
  params: Promise<{ societyId: string; membershipId: string }>;
};

export const instant = false;

export default async function EditMembershipPage({ params }: PageProps) {
  const { societyId, membershipId } = await params;
  const { me, token } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  let membership;
  try {
    membership = await fetchMembershipById(token, societyId, membershipId);
    if (!membership) {
      redirect(`/societies/${societyId}/members`);
    }
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/members/${membershipId}`}
        labelKey="nav.members"
      />
      <StructureFlowNav
        societyId={societyId}
        step="members"
        unitId={membership.primaryUnitId ?? undefined}
      />
      <MembershipForm
        societyId={societyId}
        membership={membership}
        canManage
      />
    </div>
  );
}