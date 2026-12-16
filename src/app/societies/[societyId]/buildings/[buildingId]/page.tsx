import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { BuildingDetailView } from "@/features/society-structure/components/building-detail";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";

type PageProps = {
  params: Promise<{ societyId: string; buildingId: string }>;
};

export const instant = false;

export default async function BuildingDetailPage({ params }: PageProps) {
  const { societyId, buildingId } = await params;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/buildings`}
        labelKey="nav.buildings"
      />
      <StructureFlowNav
        societyId={societyId}
        step="buildings"
        buildingId={buildingId}
      />
      <BuildingDetailView
        societyId={societyId}
        buildingId={buildingId}
        canManage
      />
    </div>
  );
}