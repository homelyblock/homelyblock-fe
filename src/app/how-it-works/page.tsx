import { HowItWorksSteps } from "@/features/marketing/how-it-works-steps";
import { PublicPage } from "@/features/marketing/public-page";
import { publicPageMetadata } from "@/features/marketing/public-metadata";

export const metadata = publicPageMetadata({
  title: "How it works",
  description:
    "How a society administrator sets up HomelyBlock and how a resident is connected.",
  path: "/how-it-works",
});

export const instant = false;

export default function HowItWorksPage() {
  return (
    <PublicPage
      layout="wide"
      visual="lobby"
      title="How it works"
      description="Five steps, with the checks the product actually applies."
    >
      <HowItWorksSteps />
    </PublicPage>
  );
}
