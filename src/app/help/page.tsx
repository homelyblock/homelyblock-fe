import { HelpTopics } from "@/features/marketing/help-topics";
import { PublicPage } from "@/features/marketing/public-page";
import { publicPageMetadata } from "@/features/marketing/public-metadata";

export const metadata = publicPageMetadata({
  title: "Help Center",
  description:
    "Short guides for getting started, society administration, resident use, billing, and account security.",
  path: "/help",
});

export const instant = false;

export default function HelpPage() {
  return (
    <PublicPage
      layout="wide"
      visual="contact"
      title="Help Center"
      description="Guides for the features that exist. Society complaints are not platform tickets."
    >
      <HelpTopics />
    </PublicPage>
  );
}
