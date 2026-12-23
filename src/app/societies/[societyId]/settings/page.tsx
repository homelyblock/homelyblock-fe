import { BackLink } from "@/components/layout/back-link";
import { PushToggle } from "@/features/notifications/components/push-toggle";
import { canManageSociety, loadCurrentSession } from "@/features/shell/access";
import { SocietyDetailView } from "@/features/societies/components/society-detail";

type PageProps = {
  params: Promise<{ societyId: string }>;
};

export const instant = false;

/** Open to every member: alerts are personal. Only managers can edit the society. */
export default async function SocietySettingsPage({ params }: PageProps) {
  const { societyId } = await params;
  const { me } = await loadCurrentSession();

  return (
    <div className="space-y-4">
      <BackLink
        href={`/societies/${societyId}`}
        labelKey="nav.overview"
        titleKey="nav.settings"
      />
      <SocietyDetailView
        societyId={societyId}
        canEdit={canManageSociety(me, societyId)}
      />
      <PushToggle />
    </div>
  );
}
