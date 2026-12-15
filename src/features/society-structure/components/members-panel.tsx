"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { preservedSubmit } from "@/lib/form-submit";
import { Suspense, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { OptionSearch } from "@/components/ui/option-search";
import { ListPager } from "@/components/ui/list-pager";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  controlClassName,
  filterControlClassName,
  searchIconButtonClassName,
} from "@/components/ui/control";
import { formatStatus } from "@/components/ui/status-tone";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { securityGuardInvitationsEnabled } from "@/config/security-guard-invitations";
import { useI18n } from "@/i18n/provider";
import { UserSearchSelector } from "@/features/societies/components/user-search-selector";
import type { UserSearchItem } from "@/features/societies/types";
import { useListStatusParam } from "@/lib/use-list-status-param";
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
import { GuardProfilePanel } from "./guard-profile-panel";

const MEMBER_STATUSES: Membership["status"][] = [
  "INVITED",
  "ACTIVE",
  "SUSPENDED",
  "REMOVED",
];

type MembersPanelProps = {
  societyId: string;
  canManage: boolean;
};

export function MembersPanel(props: MembersPanelProps) {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={<LoadingSkeleton label={t("members.loading")} variant="list" />}
    >
      <MembersPanelInner {...props} />
    </Suspense>
  );
}

function MembersPanelInner({ societyId, canManage }: MembersPanelProps) {
  const { t, intl } = useI18n();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [selectedUser, setSelectedUser] = useState<UserSearchItem | null>(null);
  const [editing, setEditing] = useState<Membership | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<Membership | null>(null);
  const [suspendUpdate, setSuspendUpdate] = useState<{
    role?: "SOCIETY_ADMIN" | "RESIDENT_USER";
    status: "SUSPENDED";
    primaryUnitId?: string | null;
  } | null>(null);
  const [suspendError, setSuspendError] = useState<string | undefined>();
  const suspendLock = useRef(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [unitSearch, setUnitSearch] = useState("");
  const [inviteRole, setInviteRole] =
    useState<AdminInvitableMembershipRole>("RESIDENT_USER");
  const guardInvitesEnabled = securityGuardInvitationsEnabled();
  const { status: listStatus, setStatus: setListStatus } =
    useListStatusParam(MEMBER_STATUSES);

  useEffect(() => {
    setPage(1);
  }, [listStatus]);

  const membersQuery = useQuery({
    queryKey: ["members", societyId, page, submittedSearch, listStatus || "all"],
    enabled: canManage,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchMembers(token, societyId, {
        page,
        limit: 25,
        ...(submittedSearch ? { q: submittedSearch } : {}),
        ...(listStatus ? { status: listStatus } : {}),
      });
    },
  });

  const activeMembersQuery = useQuery({
    queryKey: ["members", societyId, "active-admins"],
    enabled: canManage,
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
    enabled: canManage,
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

  function onCreate(formData: FormData, form: HTMLFormElement) {
    const role = (formData.get("role") as string) || inviteRole;
    // UX gate only — server rejects guard invite/activate/reissue when disabled.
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
        role === "SECURITY_GUARD" ? "" : formData.get("primaryUnitId") || "",
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const next: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(flattened)) {
        if (value && value.length > 0) {
          next[key] = value;
        }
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
        await createMembership(token, societyId, {
          userId: parsed.data.userId,
          role: parsed.data.role,
          status: parsed.data.status,
          ...(!isGuard && parsed.data.primaryUnitId
            ? { primaryUnitId: parsed.data.primaryUnitId }
            : {}),
        });
        setStatus("success");
        setMessage(t("feedback.invitationCreated"));
        setSelectedUser(null);
        setInviteRole("RESIDENT_USER");
        form.reset();
        await queryClient.invalidateQueries({
          queryKey: ["members", societyId],
        });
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
    if (!editing) {
      return;
    }

    const editingGuard = editing.role === "SECURITY_GUARD";
    if (editingGuard) {
      const parsed = updateGuardMembershipSchema.safeParse({
        status: formData.get("status"),
      });
      if (!parsed.success) {
        const flattened = parsed.error.flatten().fieldErrors;
        const next: Record<string, string[]> = {};
        for (const [key, value] of Object.entries(flattened)) {
          if (value && value.length > 0) {
            next[key] = value;
          }
        }
        setFieldErrors(next);
        setStatus("error");
        setMessage(t("common.checkFields"));
        return;
      }
      const payload = {
        status: parsed.data.status,
        primaryUnitId: null as string | null,
      };
      if (editing.status === "ACTIVE" && payload.status === "SUSPENDED") {
        setFieldErrors({});
        setSuspendError(undefined);
        setSuspendUpdate({ ...payload, status: "SUSPENDED" });
        setSuspendTarget(editing);
        return;
      }
      setFieldErrors({});
      guard(async () => {
        try {
          const token = await getBrowserAccessToken();
          if (!token) {
            throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
          }
          await updateMembership(token, editing.id, payload);
          setStatus("success");
          setMessage(t("feedback.membershipUpdated"));
          setEditing(null);
          await queryClient.invalidateQueries({
            queryKey: ["members", societyId],
          });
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
        if (value && value.length > 0) {
          next[key] = value;
        }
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
    if (editing.status === "ACTIVE" && payload.status === "SUSPENDED") {
      setFieldErrors({});
      setSuspendError(undefined);
      setSuspendUpdate({ ...payload, status: "SUSPENDED" });
      setSuspendTarget(editing);
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }

        await updateMembership(token, editing.id, payload);
        setStatus("success");
        setMessage(t("feedback.membershipUpdated"));
        setEditing(null);
        await queryClient.invalidateQueries({
          queryKey: ["members", societyId],
        });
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

  if (!canManage) {
    return null;
  }

  if (membersQuery.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("members.title")} />
        <LoadingSkeleton label={t("members.loading")} variant="list" />
      </div>
    );
  }

  if (membersQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("members.title")} />
        <QueryError
          message={
            membersQuery.error instanceof ApiError
              ? membersQuery.error.message
              : t("members.loadError")
          }
          onRetry={() => void membersQuery.refetch()}
          retryLabel={t("common.retry")}
        />
      </div>
    );
  }

  const members = membersQuery.data?.items ?? [];
  const units = unitsQuery.data?.items ?? [];
  const activeAdmins = activeMembersQuery.data?.items ?? [];
  const activeAdminCount = activeMembersQuery.data?.total ?? activeAdmins.length;
  const protectsLastAdmin =
    editing !== null &&
    editing.role === "SOCIETY_ADMIN" &&
    editing.status === "ACTIVE" &&
    activeAdminCount <= 1;
  const soleAdminId =
    activeAdminCount === 1
      ? activeAdmins.find((member) => member.role === "SOCIETY_ADMIN")?.id
      : undefined;

  function confirmSuspend() {
    const member = suspendTarget;
    if (!member || pending || suspendLock.current) return;
    suspendLock.current = true;
    setSuspendError(undefined);
    const started = guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await updateMembership(
          token,
          member.id,
          suspendUpdate ?? { status: "SUSPENDED" },
        );
        setSuspendTarget(null);
        setSuspendUpdate(null);
        setStatus("success");
        setMessage(t("directory.suspended", { name: member.displayName }));
        setEditing(null);
        await queryClient.invalidateQueries({
          queryKey: ["members", societyId],
        });
      } catch (error) {
        setSuspendError(
          error instanceof ApiError
            ? error.message
            : t("directory.suspendFailed"),
        );
      } finally {
        suspendLock.current = false;
      }
    });
    if (!started) suspendLock.current = false;
  }

  function changeStatus(memberId: string, status: "ACTIVE") {
    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await updateMembership(token, memberId, { status });
        setStatus("success");
        setMessage(t("directory.activated"));
        setEditing(null);
        await queryClient.invalidateQueries({
          queryKey: ["members", societyId],
        });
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

  function reissue(memberId: string) {
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
        }
        await updateMembership(token, memberId, { reissue: true });
        setStatus("success");
        setMessage(t("directory.reissued"));
        await queryClient.invalidateQueries({ queryKey: ["members", societyId] });
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError ? error.message : t("directory.updateFailed"),
        );
      }
    });
  }

  function revoke(memberId: string) {
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
        }
        await updateMembership(token, memberId, { status: "REMOVED" });
        setStatus("success");
        setMessage(t("directory.revoked"));
        setEditing(null);
        await queryClient.invalidateQueries({ queryKey: ["members", societyId] });
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError ? error.message : t("directory.updateFailed"),
        );
      }
    });
  }

  function inviteDate(value?: string | null) {
    if (!value) return "";
    return new Intl.DateTimeFormat(intl, { dateStyle: "medium" }).format(
      new Date(value),
    );
  }

  return (
    <div className="module-stack">
      <AuthStatus status={status} message={message} />
      <div className="space-y-3">
        <PageHeader
          title={t("members.title")}
          description={
            canManage
              ? "Invite residents and admins, then manage membership status from this list."
              : undefined
          }
        />
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSubmittedSearch(search.trim());
          }}
        >
          <label className="sr-only" htmlFor="member-list-search">
            {t("directory.searchMembers")}
          </label>
          <div className="flex min-w-0 flex-1 gap-2">
            <input
              id="member-list-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("directory.searchMembers")}
              className={`${controlClassName} min-w-0 flex-1`}
            />
            <button
              type="submit"
              aria-label={t("directory.search")}
              title={t("directory.search")}
              className={searchIconButtonClassName}
            >
              <Search aria-hidden className="size-4" strokeWidth={2} />
            </button>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="member-status-filter" className="sr-only">
              {t("directory.status")}
            </label>
            <select
              id="member-status-filter"
              value={listStatus}
              onChange={(event) => {
                setListStatus(
                  event.target.value as Membership["status"] | "",
                );
              }}
              className={filterControlClassName}
              aria-label={t("directory.status")}
            >
              <option value="">{t("work.allStatuses")}</option>
              {MEMBER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {formatStatus(value)}
                </option>
              ))}
            </select>
          </div>
        </form>
        {members.length === 0 ? (
          <EmptyState
            title={t("members.empty")}
            description={
              listStatus
                ? undefined
                : "Invite a resident or administrator to this society."
            }
          />
        ) : (
          <ul className="module-list">
            {members.map((member) => {
              const actions: ActionMenuItem[] = [];
              if (canManage) {
                if (member.invitationState === "PENDING") {
                  actions.push({
                    key: "activate",
                    label: t("members.activate"),
                    primary: true,
                    disabled: pending,
                    onClick: () => changeStatus(member.id, "ACTIVE"),
                  });
                  actions.push({
                    key: "revoke",
                    label: t("directory.revoke"),
                    variant: "outline",
                    disabled: pending,
                    onClick: () => revoke(member.id),
                  });
                }
                if (
                  member.invitationState === "EXPIRED" ||
                  member.status === "REMOVED"
                ) {
                  actions.push({
                    key: "reissue",
                    label: t("directory.reissue"),
                    primary: true,
                    disabled: pending,
                    onClick: () => reissue(member.id),
                  });
                }
                if (
                  member.status === "SUSPENDED" ||
                  member.status === "REMOVED"
                ) {
                  actions.push({
                    key: "restore",
                    label: t("members.restore"),
                    primary: true,
                    disabled: pending,
                    onClick: () => changeStatus(member.id, "ACTIVE"),
                  });
                }
                if (member.status === "ACTIVE" && member.id !== soleAdminId) {
                  actions.push({
                    key: "suspend",
                    label: t("members.suspend"),
                    variant: "outline",
                    disabled: pending,
                    onClick: () => {
                      setSuspendError(undefined);
                      setSuspendTarget(member);
                    },
                  });
                }
                actions.push({
                  key: "edit",
                  label: t("common.edit"),
                  variant: "outline",
                  // Keep Edit in the overflow when other actions exist so the
                  // row stays a single compact line on phones.
                  primary: actions.length === 0,
                  disabled: pending,
                  onClick: () => {
                    setEditing(member);
                    setStatus("idle");
                    setMessage(undefined);
                  },
                });
              }

              return (
                <li key={member.id} className="list-row px-3 py-2.5 sm:px-3.5">
                  <EntityIdentity
                    title={member.displayName}
                    email={member.email}
                    subtitle={
                      member.email ? (
                        <span className="block truncate">{member.email}</span>
                      ) : null
                    }
                    meta={
                      <>
                        <StatusBadge value={member.role} />
                        <StatusBadge
                          value={
                            member.invitationState === "EXPIRED"
                              ? "EXPIRED"
                              : member.status
                          }
                        />
                        {member.invitationState === "EXPIRED" ? (
                          <span className="text-xs text-muted-foreground">
                            {t("directory.expiredOn", {
                              date: inviteDate(member.invitationExpiresAt),
                            })}
                          </span>
                        ) : null}
                        {member.invitationState === "PENDING" ? (
                          <span className="text-xs text-muted-foreground">
                            {t("directory.expiresOn", {
                              date: inviteDate(member.invitationExpiresAt),
                            })}
                          </span>
                        ) : null}
                      </>
                    }
                    trailing={
                      canManage ? <ActionMenu actions={actions} /> : null
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
        <ListPager
          page={page}
          pageSize={membersQuery.data?.limit ?? 25}
          total={membersQuery.data?.total ?? 0}
          disabled={membersQuery.isFetching}
          onPage={setPage}
        />
      </div>

      {canManage && !editing ? (
        <form
          noValidate onSubmit={preservedSubmit(onCreate)}
          className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
        >
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {t("members.add")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("directory.inviteHelp", {
                days: membersQuery.data?.invitationTtlDays ?? 14,
              })}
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
                defaultValue=""
                className={controlClassName}
              >
                <option value="">{t("directory.none")}</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.unitNumber}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button type="submit" disabled={pending}>
            {pending ? t("members.inviting") : t("members.invite")}
          </Button>
        </form>
      ) : null}

      {canManage && editing ? (
        <form
          noValidate onSubmit={preservedSubmit(onUpdate)}
          className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
          key={editing.id}
        >
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {t("directory.editMembership")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {editing.displayName}
              {editing.email ? ` · ${editing.email}` : ""}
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
              {editing.role === "SECURITY_GUARD" ? (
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
                  defaultValue={editing.role}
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
                defaultValue={editing.status}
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

          {editing.role === "SECURITY_GUARD" ? (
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
                defaultValue={editing.primaryUnitId ?? ""}
                className={controlClassName}
              >
                <option value="">{t("directory.none")}</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.unitNumber}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? t("common.saving") : t("directory.updateMembership")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setEditing(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      ) : null}

      {editing?.role === "SECURITY_GUARD" && canManage ? (
        <GuardProfilePanel
          societyId={societyId}
          membershipId={editing.id}
          canManage={canManage}
        />
      ) : null}
      <ConfirmDialog
        open={suspendTarget !== null}
        title={
          suspendTarget
            ? t("directory.suspendTitle", { name: suspendTarget.displayName })
            : t("directory.suspendConfirm")
        }
        description={
          suspendTarget
            ? t("directory.suspendBody", {
                who: suspendTarget.email ?? suspendTarget.displayName,
              })
            : undefined
        }
        confirmLabel={t("directory.suspendConfirm")}
        pending={pending}
        error={suspendError}
        onCancel={() => {
          if (pending) return;
          setSuspendTarget(null);
          setSuspendUpdate(null);
          setSuspendError(undefined);
        }}
        onConfirm={confirmSuspend}
      />
    </div>
  );
}
