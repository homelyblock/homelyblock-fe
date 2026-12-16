import { FeaturesExplorer } from "@/features/marketing/features-explorer";
import { PublicPage } from "@/features/marketing/public-page";
import { publicPageMetadata } from "@/features/marketing/public-metadata";

export const metadata = publicPageMetadata({
  title: "Features",
  description:
    "Society workflows HomelyBlock supports today—homes, bills, visitors, notices, and more.",
  path: "/features",
});

export const instant = false;

export default function FeaturesPage() {
  return (
    <PublicPage
      layout="wide"
      visual="buildings"
      title="Features"
      description="Tap a workflow to see what HomelyBlock covers. Only shipped product is listed."
    >
      <FeaturesExplorer />
    </PublicPage>
  );
}
