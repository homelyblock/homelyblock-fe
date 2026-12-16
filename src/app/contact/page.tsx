import { ContactExplorer } from "@/features/marketing/contact-explorer";
import { PublicPage } from "@/features/marketing/public-page";
import { publicPageMetadata } from "@/features/marketing/public-metadata";

export const metadata = publicPageMetadata({
  title: "Contact",
  description:
    "Send a message about the HomelyBlock platform. Society complaints stay with your society administrator.",
  path: "/contact",
});

export const instant = false;

export default function ContactPage() {
  return (
    <PublicPage
      layout="wide"
      visual="contact"
      title="Contact"
      description="Choose what you need—platform help, society issues, or a security report."
    >
      <ContactExplorer />
    </PublicPage>
  );
}
