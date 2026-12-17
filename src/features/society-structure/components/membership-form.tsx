"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { controlClassName } from "@/components/ui/control";
import { OptionSearch } from "@/components/ui/option-search";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { securityGuardInvitationsEnabled } from "@/config/security-guard-invitations";
import { useI18n } from "@/i18n/provider";
import { UserSearchSelector } from "@/features/societies/components/user-search-selector";
import type { UserSearchItem } from "@/features/societies/types";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { ApiError } from "@/services/api-client";
import {
  createMembership,
  fetchMembers,
  fetchUnits,
  updateMembership,
} from "../api";
import {
  createMembershipSchema,
  updateGuardMembershipSchema,
  updateMembershipSchema,
} from "../schemas";
import type { AdminInvitableMembershipRole, Membership } from "../types";
import type { MembershipStatusUpdate } from "../use-membership-actions";
import { useMembershipActions } from "../use-membership-actions";
import { formatUnitLabel } from "../unit-label";
import { GuardProfilePanel } from "./guard-profile-panel";

type MembershipFormProps = {
  societyId: string;
  membership?: Membership;
  defaultUnitId?: string;
  canManage: boolean;
};

export function MembershipForm({
  societyId,
  membership,
  defaultUnitId,
  canManage,
}: MembershipFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [selectedUser, setSelectedUser] = useState<UserSearchItem | null>(null);
  const [unitSearch, setUnitSearch] = useState("");
  const [inviteRole, setInviteRole] =
    useState<AdminInvitableMembershipRole>("RESIDENT_USER");
  const guardInvitesEnabled = securityGuardInvitationsEnabled();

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

  const activeMembersQuery = useQuery({
    queryKey: ["members", societyId, "active-admins"],
    enabled: Boolean(membership),
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchMembers(token, societyId, {
        status: "ACTIVE",
        role: "SOCIETY_ADMIN",
        limit: 100,
      });
    },
  });

  const unitsQuery = useQuery({
    queryKey: ["units", societyId, "options", unitSearch],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchUnits(token, societyId, {
        limit: 100,
        ...(unitSearch.trim() ? { q: unitSearch.trim() } : {}),
      });
    },
  });

  const units = unitsQuery.data?.items ?? [];
  const activeAdmins = activeMembersQuery.data?.items ?? [];
  const activeAdminCount =
    activeMembersQuery.data?.total ?? activeAdmins.length;
  const protectsLastAdmin =
    membership !== undefined &&
    membership.role === "SOCIETY_ADMIN" &&
    membership.status === "ACTIVE" &&
    activeAdminCount <= 1;

  function onCreate(formData: FormData) {
    const role = (formData.get("role") as string) || inviteRole;
    if (role === "SECURITY_GUARD" && !guardInvitesEnabled) {
      setStatus("error");
      setMessage(t("directory.securityGuardInvitesDisabled"));
      return;
    }
    const parsed = createMembershipSchema.safeParse({
      userId: selectedUser?.id ?? "",
      role,
      status: "INVITED",
      primaryUnitId:
        role === "SECURITY_GUARD"
          ? ""
          : formData.get("primaryUnitId") ||
            defaultUnitId ||
            "",
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const next: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(flattened)) {
        if (value && value.length > 0) next[key] = value;
      }
      setFieldErrors(next);
      setStatus("error");
      setMessage(t("common.checkFields"));
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }

        const isGuard = parsed.data.role === "SECURITY_GUARD";
        const created = await createMembership(token, societyId, {
          userId: parsed.data.userId,
          role: parsed.data.role,
          status: parsed.data.status,
          ...(!isGuard && parsed.data.primaryUnitId
            ? { primaryUnitId: parsed.data.primaryUnitId }
            : {}),
        });
        await queryClient.invalidateQueries({
          queryKey: ["members", societyId],
        });
        router.push(`/societies/${societyId}/members/${created.id}`);
        router.refresh();
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("directory.createFailed"),
        );
      }
    });
  }

  function onUpdate(formData: FormData) {
    if (!membership) return;

    const editingGuard = membership.role === "SECURITY_GUARD";
    if (editingGuard) {
      const parsed = updateGuardMembershipSchema.safeParse({
        status: formData.get("status"),
      });
      if (!parsed.success) {
        setFieldErrors(parsed.error.flatten().fieldErrors);
        setStatus("error");
        setMessage(t("common.checkFields"));
        return;
      }
      const payload = {
        status: parsed.data.status,
        primaryUnitId: null as string | null,
      };
      if (membership.status === "ACTIVE" && payload.status === "SUSPENDED") {
        setFieldErrors({});
        actions.requestSuspend(membership, {
          ...payload,
          status: "SUSPENDED",
        } as MembershipStatusUpdate);
        return;
      }
      setFieldErrors({});
      guard(async () => {
        try {
          const token = await getBrowserAccessToken();
          if (!token) {
            throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
          }
          await updateMembership(token, membership.id, payload);
          await queryClient.invalidateQueries({
            queryKey: ["members", societyId],
          });
          router.push(`/societies/${societyId}/members/${membership.id}`);
          router.refresh();
        } catch (error) {
          setStatus("error");
          setMessage(
            error instanceof ApiError
              ? error.message
              : t("directory.updateFailed"),
          );
        }
      });
      return;
    }

    const parsed = updateMembershipSchema.safeParse({
      role: formData.get("role"),
      status: formData.get("status"),
      primaryUnitId: formData.get("primaryUnitId") || "",
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const next: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(flattened)) {
        if (value && value.length > 0) next[key] = value;
      }
      setFieldErrors(next);
      setStatus("error");
      setMessage(t("common.checkFields"));
      return;
    }

    const payload = {
      role: parsed.data.role,
      status: parsed.data.status,
      primaryUnitId: parsed.data.primaryUnitId
        ? parsed.data.primaryUnitId
        : null,
    };
    if (membership.status === "ACTIVE" && payload.status === "SUSPENDED") {
      setFieldErrors({});
      actions.requestSuspend(membership, {
        ...payload,
        status: "SUSPENDED",
      });
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await updateMembership(token, membership.id, payload);
        await queryClient.invalidateQueries({
          queryKey: ["members", societyId],
        });
        router.push(`/societies/${societyId}/members/${membership.id}`);
        router.refresh();
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("directory.updateFailed"),
        );
      }
    });
  }

  const ttlDays = 14;

  if (!membership) {
    return (
      <>
        <form
          noValidate
          onSubmit={preservedSubmit(onCreate)}
          className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
        >
          <div>
            <h1 className="text-base font-semibold text-foreground">
              {t("members.add")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("directory.inviteHelp", { days: ttlDays })}
            </p>
          </div>

          <UserSearchSelector
            label={t("forms.registeredUser")}
            inputId="member-search"
            societyId={societyId}
            canSearch={canManage}
            selected={selectedUser}
            onSelect={setSelectedUser}
            error={fieldErrors.userId}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="member-role"
              className="block text-sm font-medium text-foreground"
            >
              {t("members.role")}
            </label>
            <select
              id="member-role"
              name="role"
              value={inviteRole}
              onChange={(event) =>
                setInviteRole(
                  event.target.value as AdminInvitableMembershipRole,
                )
              }
              className={controlClassName}
            >
              <option value="RESIDENT_USER">{t("members.resident")}</option>
              <option value="SOCIETY_ADMIN">{t("members.admin")}</option>
              {guardInvitesEnabled ? (
                <option value="SECURITY_GUARD">
                  {t("members.securityGuard")}
                </option>
              ) : null}
            </select>
            <p className="text-xs text-muted-foreground">
              {guardInvitesEnabled && inviteRole === "SECURITY_GUARD"
                ? t("directory.securityGuardHint")
                : t("directory.roleHint")}
            </p>
          </div>

          {guardInvitesEnabled && inviteRole === "SECURITY_GUARD" ? (
            <p className="text-sm text-muted-foreground">
              {t("directory.securityGuardNoUnit")}
            </p>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="member-unit"
                className="block text-sm font-medium text-foreground"
              >
                {t("directory.primaryUnitOptional")}
              </label>
              <OptionSearch
                id="member-unit-search"
                label={t("work.findUnit")}
                value={unitSearch}
                onChange={setUnitSearch}
                total={unitsQuery.data?.total}
                shown={units.length}
                requireSubmit
              />
              <select
                id="member-unit"
                name="primaryUnitId"
                defaultValue={defaultUnitId ?? ""}
                className={controlClassName}
              >
                <option value="">{t("directory.none")}</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {formatUnitLabel(unit)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <AuthStatus status={status} message={message} />
          <Button type="submit" disabled={pending}>
            {pending ? t("members.inviting") : t("members.invite")}
          </Button>
        </form>
      </>
    );
  }

  return (
    <>
      <form
        noValidate
        onSubmit={preservedSubmit(onUpdate)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
        key={membership.id}
      >
        <div>
          <h1 className="text-base font-semibold text-foreground">
            {t("directory.editMembership")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {membership.displayName}
            {membership.email ? ` · ${membership.email}` : ""}
          </p>
          {protectsLastAdmin ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("directory.lastAdmin")}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-member-role"
              className="block text-sm font-medium text-foreground"
            >
              {t("members.role")}
            </label>
            {membership.role === "SECURITY_GUARD" ? (
              <>
                <input
                  id="edit-member-role"
                  type="text"
                  readOnly
                  value={t("members.securityGuard")}
                  className={controlClassName}
                />
                <p className="text-xs text-muted-foreground">
                  {t("directory.securityGuardRoleLocked")}
                </p>
              </>
            ) : (
              <select
                id="edit-member-role"
                name="role"
                defaultValue={membership.role}
                className={controlClassName}
              >
                <option value="RESIDENT_USER" disabled={protectsLastAdmin}>
                  {t("members.resident")}
                </option>
                <option value="SOCIETY_ADMIN">{t("members.admin")}</option>
              </select>
            )}
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="edit-member-status"
              className="block text-sm font-medium text-foreground"
            >
              {t("directory.status")}
            </label>
            <select
              id="edit-member-status"
              name="status"
              defaultValue={membership.status}
              className={controlClassName}
            >
              <option value="INVITED" disabled={protectsLastAdmin}>
                {t("status.INVITED")}
              </option>
              <option value="ACTIVE">{t("status.ACTIVE")}</option>
              <option value="SUSPENDED" disabled={protectsLastAdmin}>
                {t("status.SUSPENDED")}
              </option>
              <option value="REMOVED" disabled={protectsLastAdmin}>
                {t("status.REMOVED")}
              </option>
            </select>
          </div>
        </div>

        {membership.role === "SECURITY_GUARD" ? (
          <p className="text-sm text-muted-foreground">
            {t("directory.securityGuardNoUnit")}
          </p>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="edit-member-unit"
              className="block text-sm font-medium text-foreground"
            >
              {t("directory.primaryUnit")}
            </label>
            <OptionSearch
              id="edit-member-unit-search"
              label={t("work.findUnit")}
              value={unitSearch}
              onChange={setUnitSearch}
              total={unitsQuery.data?.total}
              shown={units.length}
              requireSubmit
            />
            <select
              id="edit-member-unit"
              name="primaryUnitId"
              defaultValue={membership.primaryUnitId ?? ""}
              className={controlClassName}
            >
              <option value="">{t("directory.none")}</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {formatUnitLabel(unit)}
                </option>
              ))}
            </select>
          </div>
        )}

        <AuthStatus status={status} message={message} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? t("common.saving") : t("directory.updateMembership")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() =>
              router.push(
                `/societies/${societyId}/members/${membership.id}`,
              )
            }
          >
            {t("common.cancel")}
          </Button>
        </div>
      </form>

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