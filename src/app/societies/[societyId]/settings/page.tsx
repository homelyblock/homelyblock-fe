import { redirect } from "next/navigation";
import { BackLink } from "@/components/layout/back-link";
import {
  directoryAccessRedirect,
  loadCurrentSession,
} from "@/features/shell/access";
import { SocietyDetailView } from "@/features/societies/components/society-detail";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

export default async function SocietySettingsPage({ params }: PageProps) {
  const { societyId } = await params;
  const { me } = await loadCurrentSession();
  const destination = directoryAccessRedirect(me, societyId);
  if (destination) redirect(destination);

  return (
    <div className="space-y-6">
      <BackLink
        href={`/societies/${societyId}`}
        labelKey="nav.overview"
        title="Society settings"
      />
      <SocietyDetailView societyId={societyId} canEdit />
    </div>
  );
}