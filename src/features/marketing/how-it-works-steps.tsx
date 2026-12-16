import Image from "next/image";
import Link from "next/link";
import { publicVisuals } from "@/features/marketing/public-visuals";

const STEPS: {
  body: string;
  visual: keyof typeof publicVisuals;
}[] = [
  {
    body: "A society administrator creates an account on the sign-up page and confirms the email sent by the sign-in service. The platform owner account is not created here.",
    visual: "auth",
  },
  {
    body: "The administrator configures the society during onboarding, or a platform owner creates the society and assigns an administrator.",
    visual: "society",
  },
  {
    body: "The administrator adds buildings and units.",
    visual: "buildings",
  },
  {
    body: "A resident creates their own login. An administrator then connects that existing account. The membership starts as invited and does not reveal society records until it is activated. HomelyBlock does not email an invitation link.",
    visual: "household",
  },
  {
    body: "The society uses notices, visitors, bills, complaints, the household list, and the services directory. Each request is checked against the caller’s role and society.",
    visual: "lobby",
  },
];

export function HowItWorksSteps() {
  return (
    <>
      <ol className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {STEPS.map((step, index) => {
          const asset = publicVisuals[step.visual];
          return (
            <li
              key={step.body}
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
              <div className="p-4 sm:p-5">
                <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                  Step {index + 1}
                </span>
                <p className="mt-2 text-sm leading-6 text-foreground">{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 max-w-3xl text-sm leading-6 text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
        A person can hold memberships in more than one society. Opening one society does
        not open another. Read the <Link href="/faq">FAQ</Link> for membership and billing
        questions.
      </p>
    </>
  );
}
