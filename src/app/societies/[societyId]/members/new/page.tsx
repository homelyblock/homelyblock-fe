import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { MembershipForm } from "@/features/society-structure/components/membership-form";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";

type PageProps = {
  params: Promise<{ societyId: string }>;
  searchParams: Promise<{ unitId?: string }>;
};

export const instant = false;

export default async function NewMemberPage({ params, searchParams }: PageProps) {
  const { societyId } = await params;
  const { unitId } = await searchParams;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/members`}
        labelKey="nav.members"
      />
      <StructureFlowNav
        societyId={societyId}
        step="members"
        unitId={unitId}
      />
      <MembershipForm
        societyId={societyId}
        canManage
        defaultUnitId={unitId}
      />
    </div>
  );
}