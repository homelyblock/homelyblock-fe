import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import { redirectForLoadFailure } from "@/features/shell/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";
import { UnitForm } from "@/features/society-structure/components/unit-form";
import { fetchUnit } from "@/features/society-structure/api";

type PageProps = {
  params: Promise<{ societyId: string; unitId: string }>;
};

export const instant = false;

export default async function EditUnitPage({ params }: PageProps) {
  const { societyId, unitId } = await params;
  const { me, token } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  let unit;
  try {
    unit = await fetchUnit(token, societyId, unitId);
  } catch (error) {
    redirectForLoadFailure(error);
  }

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/units/${unitId}`}
        labelKey="nav.units"
      />
      <StructureFlowNav
        societyId={societyId}
        step="units"
        buildingId={unit.buildingId}
      />
      <UnitForm societyId={societyId} unit={unit} />
    </div>
  );
}