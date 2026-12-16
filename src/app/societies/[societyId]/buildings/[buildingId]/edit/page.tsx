import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { BuildingForm } from "@/features/society-structure/components/building-form";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";
import { fetchBuilding } from "@/features/society-structure/api";

type PageProps = {
  params: Promise<{ societyId: string; buildingId: string }>;
};

export const instant = false;

export default async function EditBuildingPage({ params }: PageProps) {
  const { societyId, buildingId } = await params;
  const { me, token } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  let building;
  try {
    building = await fetchBuilding(token, societyId, buildingId);
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/buildings/${buildingId}`}
        labelKey="nav.buildings"
      />
      <StructureFlowNav
        societyId={societyId}
        step="buildings"
        buildingId={buildingId}
      />
      <BuildingForm societyId={societyId} building={building} />
    </div>
  );
}