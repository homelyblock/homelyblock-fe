import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { MembershipDetailView } from "@/features/society-structure/components/membership-detail";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";

type PageProps = {
  params: Promise<{ societyId: string; membershipId: string }>;
};

export const instant = false;

export default async function MembershipDetailPage({ params }: PageProps) {
  const { societyId, membershipId } = await params;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/members`}
        labelKey="nav.members"
      />
      <StructureFlowNav societyId={societyId} step="members" />
      <MembershipDetailView
        societyId={societyId}
        membershipId={membershipId}
        canManage
      />
    </div>
  );
}