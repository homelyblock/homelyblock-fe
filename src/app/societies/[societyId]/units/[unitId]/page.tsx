import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";
import { UnitDetailView } from "@/features/society-structure/components/unit-detail";

type PageProps = {
  params: Promise<{ societyId: string; unitId: string }>;
};

export const instant = false;

export default async function UnitDetailPage({ params }: PageProps) {
  const { societyId, unitId } = await params;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/units`}
        labelKey="nav.units"
      />
      <StructureFlowNav societyId={societyId} step="units" />
      <UnitDetailView societyId={societyId} unitId={unitId} canManage />
    </div>
  );
}