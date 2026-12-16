import { BackLink } from "@/components/layout/back-link";
import { redirect } from "next/navigation";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { BuildingForm } from "@/features/society-structure/components/building-form";
import { StructureFlowNav } from "@/features/society-structure/components/structure-flow-nav";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function NewBuildingPage({ params }: PageProps) {
  const { societyId } = await params;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-3 md:space-y-6">
      <BackLink
        href={`/societies/${societyId}/buildings`}
        labelKey="nav.buildings"
      />
      <StructureFlowNav societyId={societyId} step="buildings" />
      <BuildingForm societyId={societyId} />
    </div>
  );
}