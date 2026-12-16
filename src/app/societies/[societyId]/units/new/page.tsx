import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";
import { UnitForm } from "@/features/society-structure/components/unit-form";

type PageProps = {
  params: Promise<{ societyId: string }>;
  searchParams: Promise<{ buildingId?: string }>;
};

export const instant = false;

export default async function NewUnitPage({ params, searchParams }: PageProps) {
  const { societyId } = await params;
  const { buildingId } = await searchParams;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/units`}
        labelKey="nav.units"
      />
      <StructureFlowNav
        societyId={societyId}
        step="units"
        buildingId={buildingId}
      />
      <UnitForm
        societyId={societyId}
        defaultBuildingId={buildingId}
      />
    </div>
  );
}