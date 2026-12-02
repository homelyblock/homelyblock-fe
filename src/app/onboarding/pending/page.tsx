import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { homePathForAccount } from "@/features/auth/account-routing";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { loadCurrentSession } from "@/features/shell/access";
import { StatusBadge } from "@/components/ui/badge";

export const instant = false;

export default async function OnboardingPendingPage() {
  const { me } = await loadCurrentSession();
  const home = homePathForAccount(me);
  if (home !== "/onboarding/pending") {
    redirect(home);
  }

  const waiting = me.memberships.filter((membership) =>
    membership.status === "INVITED" ||
    membership.status === "SUSPENDED" ||
    membership.status === "REMOVED",
  );

  return (
    <div className="page-shell mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Waiting for access"
        description="Signing in does not open a society. A society administrator has to activate your membership first. This page does not show other residents or society directories."
      />

      {waiting.length === 0 ? (
        <p className="empty-hint">
          You do not have a society membership yet. Registering as a resident
          does not attach you to a society. Ask a society administrator to
          invite the account you used to sign in.
        </p>
      ) : (
        <ul className="module-list">
          {waiting.map((membership) => {
            const societyName = membership.society?.name ?? "A society";
            const message =
              membership.status === "INVITED"
                ? "You are invited. Notices, visitors, bills, and complaints stay unavailable until an administrator activates this membership."
                : membership.status === "SUSPENDED"
                  ? "Your access is suspended. The society stays unavailable until an administrator activates this membership again."
                  : "This membership was removed. You cannot open the society unless an administrator invites you again.";
            return (
              <li
                key={membership.id}
                className="list-row space-y-2 px-3 py-2.5 sm:px-3.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {societyName}
                  </p>
                  <StatusBadge value={membership.status} />
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  {message}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <SignOutButton />
    </div>
  );
}
