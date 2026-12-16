import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { publicVisuals } from "@/features/marketing/public-visuals";

const TOPICS: {
  title: string;
  body: ReactNode;
  visual: keyof typeof publicVisuals;
}[] = [
  {
    title: "Getting started",
    visual: "auth",
    body: (
      <>
        Society administrators <Link href="/sign-up">create an account</Link>, confirm the
        email, and set up the society. Residents create a login and wait until an
        administrator activates their membership. The{" "}
        <Link href="/how-it-works">how it works</Link> page has the order of steps.
      </>
    ),
  },
  {
    title: "Administrator guides",
    visual: "buildings",
    body: (
      <>
        After the society exists, add buildings and units, then connect existing user
        accounts. Publish notices when you are ready for residents to see them. Generate
        bills only after the maintenance configuration is set. Activate a membership before
        expecting the resident to see society data.
      </>
    ),
  },
  {
    title: "Resident guides",
    visual: "household",
    body: (
      <>
        Open your societies, then the society that was activated for you. From there you can
        read notices, view bills, raise a complaint, register an expected visitor, update
        your household, and look up service contacts. If a society is missing, the
        membership is not active yet.
      </>
    ),
  },
  {
    title: "Account and security",
    visual: "visitors",
    body: (
      <>
        Reset a password from the sign-in page. Sign out from the account menu. Platform
        owner sign-in is a separate entrance and is not linked from the public site. Report
        a product weakness from the <Link href="/security">security</Link> page.
      </>
    ),
  },
  {
    title: "Billing and payments",
    visual: "billing",
    body: (
      <>
        Bills are society records. Payments are entered by an administrator after the
        society has collected the money. HomelyBlock does not take a card or UPI payment and
        does not email a receipt from a gateway. A recorded payment can be reversed by an
        authorized administrator.
      </>
    ),
  },
  {
    title: "Complaints and support",
    visual: "contact",
    body: (
      <>
        A complaint inside a society is for that society’s administrator. A question about
        the HomelyBlock platform goes through the <Link href="/contact">contact form</Link>.
        The two are stored separately.
      </>
    ),
  },
];

export function HelpTopics() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
      {TOPICS.map((topic) => {
        const asset = publicVisuals[topic.visual];
        return (
          <section
            key={topic.title}
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="relative aspect-[2.2/1] w-full sm:aspect-[16/9]">
              <Image
                src={asset.src}
                alt=""
                fill
                sizes="(min-width: 1280px) 20rem, (min-width: 640px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="space-y-2 p-4 text-sm leading-7 sm:p-5 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4">
              <h2 className="m-0 text-base font-semibold tracking-tight text-foreground">
                {topic.title}
              </h2>
              <p className="m-0 text-muted-foreground">{topic.body}</p>
            </div>
          </section>
        );
      })}
    </div>
  );
}
