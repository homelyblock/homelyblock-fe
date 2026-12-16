"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { secondaryActionClassName } from "@/components/ui/control";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatStatus } from "@/components/ui/status-tone";
import { formatDateTime } from "@/lib/format-date";
import { ApiError } from "@/services/api-client";
import {
  fetchMembers,
  fetchMembershipById,
  fetchUnit,
} from "../api";
import { buildMembershipRowActions } from "../membership-row-actions";
import { useMembershipActions } from "../use-membership-actions";
import { GuardProfilePanel } from "./guard-profile-panel";

type MembershipDetailViewProps = {
  societyId: string;
  membershipId: string;
  canManage: boolean;
};

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-3">
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="min-w-0 text-muted-foreground break-words">{children}</dd>
    </div>
  );
}

export function MembershipDetailView({
  societyId,
  membershipId,
  canManage,
}: MembershipDetailViewProps) {
  const { t, intl } = useI18n();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();

  const actions = useMembershipActions({
    societyId,
    onSuccess: (text) => {
      setStatus("success");
      setMessage(text);
    },
    onError: (text) => {
      setStatus("error");
      setMessage(text);
    },
  });

  const query = useQuery({
    queryKey: ["membership", societyId, membershipId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      const membership = await fetchMembershipById(
        token,
        societyId,
        membershipId,
      );
      if (!membership) {
        throw new ApiError("Membership not found", 404, "NOT_FOUND");
      }
      return membership;
    },
  });

  const activeMembersQuery = useQuery({
    queryKey: ["members", societyId, "active-admins"],
    enabled: canManage,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchMembers(token, societyId, {
        status: "ACTIVE",
        role: "SOCIETY_ADMIN",
        limit: 100,
      });
    },
  });

  const unitQuery = useQuery({
    queryKey: ["unit", societyId, query.data?.primaryUnitId],
    enabled: Boolean(query.data?.primaryUnitId),
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchUnit(token, societyId, query.data!.primaryUnitId!);
    },
  });

  const inviteDate = useCallback(
    (value?: string | null) => {
      if (!value) return "";
      return new Intl.DateTimeFormat(intl, { dateStyle: "medium" }).format(
        new Date(value),
      );
    },
    [intl],
  );

  const activeAdmins = activeMembersQuery.data?.items ?? [];
  const activeAdminCount =
    activeMembersQuery.data?.total ?? activeAdmins.length;
  const soleAdminId =
    activeAdminCount === 1
      ? activeAdmins.find((member) => member.role === "SOCIETY_ADMIN")?.id
      : undefined;

  const detailActions = useMemo(() => {
    if (!query.data || !canManage) return [];
    return buildMembershipRowActions({
      member: query.data,
      soleAdminId,
      pending: actions.pending,
      t,
      changeStatus: actions.changeStatus,
      reissue: actions.reissue,
      revoke: actions.revoke,
      requestSuspend: actions.requestSuspend,
    });
  }, [actions, canManage, query.data, soleAdminId, t]);

  if (query.isLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {t("members.loading")}
      </p>
    );
  }

  if (query.isError || !query.data) {
    return (
      <p role="alert" className="inline-alert">
        {query.error instanceof ApiError
          ? query.error.message
          : t("members.loadError")}
      </p>
    );
  }

  const membership = query.data;
  const unit = unitQuery.data;

  return (
  <>
    <AuthStatus status={status} message={message} />
    <div className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5">
      <div className="detail-toolbar flex flex-wrap items-start justify-between gap-3">
        <EntityIdentity
          title={membership.displayName}
          subtitle={formatStatus(membership.role)}
          email={membership.email}
          showAvatar
        />
        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/societies/${societyId}/members/${membership.id}/edit`}
              className={secondaryActionClassName}
            >
              {t("common.edit")}
            </Link>
          </div>
        ) : null}
      </div>

      {canManage && detailActions.length > 0 ? (
        <div className="flex flex-wrap gap-2 border-t border-border/50 pt-3">
          {detailActions.map((action) => (
            <Button
              key={action.key}
              type="button"
              size="sm"
              variant={action.variant ?? (action.primary ? "secondary" : "outline")}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </div>
      ) : null}

      <dl className="space-y-3 text-sm">
        <DetailRow label={t("members.role")}>
          <StatusBadge value={membership.role} />
        </DetailRow>
        <DetailRow label={t("directory.status")}>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge
              value={
                membership.invitationState === "EXPIRED"
                  ? "EXPIRED"
                  : membership.status
              }
            />
            {membership.invitationState === "EXPIRED" ? (
              <span className="text-xs text-muted-foreground">
                {t("directory.expiredOn", {
                  date: inviteDate(membership.invitationExpiresAt),
                })}
              </span>
            ) : null}
            {membership.invitationState === "PENDING" ? (
              <span className="text-xs text-muted-foreground">
                {t("directory.expiresOn", {
                  date: inviteDate(membership.invitationExpiresAt),
                })}
              </span>
            ) : null}
          </div>
        </DetailRow>
        <DetailRow label={t("directory.primaryUnit")}>
          {membership.primaryUnitId && unit ? (
            <Link
              href={`/societies/${societyId}/units/${unit.id}`}
              className="text-primary underline-offset-2 hover:underline"
            >
              {t("forms.unitNumber")} {unit.unitNumber}
            </Link>
          ) : (
            t("directory.none")
          )}
        </DetailRow>
        <DetailRow label={t("structure.invited")}>
          {formatDateTime(membership.invitedAt ?? membership.createdAt, intl)}
        </DetailRow>
      </dl>
    </div>

    {membership.role === "SECURITY_GUARD" && canManage ? (
      <GuardProfilePanel
        societyId={societyId}
        membershipId={membership.id}
        canManage={canManage}
      />
    ) : null}

    <ConfirmDialog
      open={actions.suspendTarget !== null}
      title={
        actions.suspendTarget
          ? t("directory.suspendTitle", {
              name: actions.suspendTarget.displayName,
            })
          : t("directory.suspendConfirm")
      }
      description={
        actions.suspendTarget
          ? t("directory.suspendBody", {
              who:
                actions.suspendTarget.email ??
                actions.suspendTarget.displayName,
            })
          : undefined
      }
      confirmLabel={t("directory.suspendConfirm")}
      pending={actions.pending}
      error={actions.suspendError}
      onCancel={actions.cancelSuspend}
      onConfirm={actions.confirmSuspend}
    />
  </>
  );
}