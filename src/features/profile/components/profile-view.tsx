"use client";

import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/status-views";
import { buttonVariants } from "@/components/ui/button";
import { PersonAvatar } from "@/components/ui/entity-identity";
import { formatDate } from "@/lib/format-date";
import { formatIndianPhone } from "@/lib/indian-phone";
import { StatusBadge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/provider";
import type { Profile } from "../types";

type ProfileViewProps = {
  profile: Profile;
};

export function ProfileView({ profile }: ProfileViewProps) {
  const { t, intl } = useI18n();
  return (
    <div className="page-shell">
      <PageHeader
        title={t("work.profileTitle")}
        description={t("work.profileHelp")}
        actions={
          <Link href="/profile/edit" className={buttonVariants()}>
            {t("work.editProfile")}
          </Link>
        }
      />

      <div className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex items-start gap-3">
          <PersonAvatar
            name={profile.displayName}
            email={profile.email}
            size="md"
          />
          <dl className="min-w-0 flex-1 space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">{t("profile.displayName")}</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {profile.displayName}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="mt-0.5 text-foreground">{profile.email ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="mt-0.5 text-foreground">{formatIndianPhone(profile.phone)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("work.memberSince")}</dt>
              <dd className="mt-0.5 text-foreground">
                {formatDate(profile.createdAt, intl)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">{t("work.societies")}</h2>
        {profile.memberships.length === 0 ? (
          <EmptyState title="You are not a member of any society yet. An administrator must invite this account before you can open a society." />
        ) : (
          <ul className="module-list">
            {profile.memberships.map((membership) => {
              const active = membership.status === "ACTIVE";
              const body = (
                <>
                  <p className="text-sm font-medium text-foreground">
                    {membership.society.name}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <StatusBadge value={membership.role} />
                    <StatusBadge value={membership.status} />
                    {membership.primaryUnitId ? <span>{t("work.primaryUnitAssigned")}</span> : null}
                  </p>
                  {active ? null : (
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {membership.status === "INVITED"
                        ? "Invited. Access starts only after an administrator activates this membership."
                        : membership.status === "SUSPENDED"
                          ? "Suspended. This society is unavailable until an administrator restores access."
                          : "This membership does not grant access to the society."}
                    </p>
                  )}
                </>
              );
              return (
                <li key={membership.id}>
                  {active ? (
                    <Link
                      href={`/societies/${membership.societyId}`}
                      className="list-row block px-3.5 py-3 transition-colors hover:bg-muted/50 sm:px-4"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="list-row px-3.5 py-3 sm:px-4">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-sm leading-6 text-muted-foreground">
        This screen cannot delete an account or change a society role. A society administrator can suspend or remove a membership. Closing the login itself is handled by the organization that operates this deployment.
      </p>
    </div>
  );
}