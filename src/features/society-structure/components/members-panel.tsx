"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import { StatusBadge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import {
  ResourceListPage,
  toolbarControlClassName,
} from "@/components/ui/resource-list-page";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { userInitials } from "@/lib/user-initials";
import { formatStatus } from "@/components/ui/status-tone";
import { useListStatusParam } from "@/lib/use-list-status-param";
import { ApiError } from "@/services/api-client";
import { fetchMembers, fetchUnits } from "../api";
import { buildMembershipRowActions } from "../membership-row-actions";
import type { Membership } from "../types";
import { formatUnitLabel } from "../unit-label";
import { useMembershipActions } from "../use-membership-actions";
import { StructureFlowNav } from "./structure-flow-nav";

const PAGE_SIZE = 10;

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
  const router = useRouter();
  const searchParams = useSearchParams();
  const filterUnitId = searchParams.get("unitId") ?? "";
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const submittedSearch =
    debouncedSearch.length > 0 ? debouncedSearch : undefined;
  const { status: listStatus, setStatus: setListStatus } =
    useListStatusParam(MEMBER_STATUSES);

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

  useEffect(() => {
    setPage(1);
  }, [listStatus, submittedSearch, filterUnitId]);

  const membersQuery = useQuery({
    queryKey: [
      "members",
      societyId,
      page,
      submittedSearch ?? "",
      listStatus || "all",
    ],
    enabled: canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchMembers(token, societyId, {
        page,
        limit: PAGE_SIZE,
        ...(submittedSearch ? { q: submittedSearch } : {}),
        ...(listStatus ? { status: listStatus } : {}),
      });
    },
  });

  const unitsLabelQuery = useQuery({
    queryKey: ["units", societyId, "labels"],
    enabled: canManage,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchUnits(token, societyId, { limit: 100 });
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

  const unitLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const unit of unitsLabelQuery.data?.items ?? []) {
      map.set(unit.id, formatUnitLabel(unit));
    }
    return map;
  }, [unitsLabelQuery.data]);

  let members = membersQuery.data?.items ?? [];
  if (filterUnitId) {
    members = members.filter(
      (member) => member.primaryUnitId === filterUnitId,
    );
  }

  const getRowId = useCallback((row: Membership) => row.id, []);
  const selection = useResourceSelection(members, getRowId);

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

  const addHref = filterUnitId
    ? `/societies/${societyId}/members/new?unitId=${encodeURIComponent(filterUnitId)}`
    : `/societies/${societyId}/members/new`;

  const columns = useMemo<DataGridColumn<Membership>[]>(
    () => [
      {
        id: "name",
        header: "Member",
        mobile: "primary",
        cell: (member) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--primary)_16%,transparent)] text-[11px] font-semibold tracking-wide text-foreground md:inline-flex"
              aria-hidden
            >
              {userInitials(member.displayName)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                {member.displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground md:hidden">
                {member.email ?? formatStatus(member.role)}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "email",
        header: "Email",
        mobile: "omit",
        hideBelowMd: true,
        cell: (member) => (
          <span className="truncate text-muted-foreground">
            {member.email ?? "—"}
          </span>
        ),
      },
      {
        id: "unit",
        header: "Flat",
        mobile: "detail",
        hideBelowMd: true,
        cell: (member) =>
          member.primaryUnitId
            ? (unitLabelById.get(member.primaryUnitId) ?? "—")
            : "—",
      },
      {
        id: "role",
        header: "Role",
        mobile: "detail",
        cell: (member) => <StatusBadge value={member.role} />,
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (member) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge
              value={
                member.invitationState === "EXPIRED"
                  ? "EXPIRED"
                  : member.status
              }
            />
            {member.invitationState === "EXPIRED" ? (
              <span className="hidden text-xs text-muted-foreground lg:inline">
                {t("directory.expiredOn", {
                  date: inviteDate(member.invitationExpiresAt),
                })}
              </span>
            ) : null}
            {member.invitationState === "PENDING" ? (
              <span className="hidden text-xs text-muted-foreground lg:inline">
                {t("directory.expiresOn", {
                  date: inviteDate(member.invitationExpiresAt),
                })}
              </span>
            ) : null}
          </div>
        ),
      },
    ],
    [inviteDate, t, unitLabelById],
  );

  function resetToFirstPage() {
    setPage(1);
    selection.clearSelection();
  }

  function memberRowActions(member: Membership) {
    return buildMembershipRowActions({
      member,
      soleAdminId,
      pending: actions.pending,
      t,
      changeStatus: actions.changeStatus,
      reissue: actions.reissue,
      revoke: actions.revoke,
      requestSuspend: actions.requestSuspend,
    });
  }

  if (!canManage) {
    return null;
  }

  const hasUnits = (unitsLabelQuery.data?.total ?? 0) > 0;

  return (
    <div className="module-stack space-y-4">
      <StructureFlowNav
        societyId={societyId}
        step="members"
        unitId={filterUnitId || undefined}
      />
      <AuthStatus status={status} message={message} />
      <ResourceListPage
        title={t("members.title")}
        description={t("structure.membersListHelp")}
        search={{
          value: search,
          onChange: (value) => {
            setSearch(value);
            resetToFirstPage();
          },
          placeholder: t("directory.searchMembers"),
          label: t("directory.searchMembers"),
        }}
        filters={
          <select
            id="member-status-filter"
            aria-label={t("directory.status")}
            value={listStatus}
            onChange={(event) => {
              setListStatus(event.target.value as Membership["status"] | "");
              resetToFirstPage();
            }}
            className={toolbarControlClassName}
          >
            <option value="">{t("work.allStatuses")}</option>
            {MEMBER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </select>
        }
        toolbarActions={({ mobileFiltersButton }) => (
          <ResourceCrudActions
            addHref={addHref}
            addLabel={t("members.add")}
            afterAdd={mobileFiltersButton}
            canView={selection.hasSelection}
            canEdit={selection.hasSelection}
            onView={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/members/${selection.selected.id}`,
              );
            }}
            onEdit={() => {
              if (!selection.selected) return;
              router.push(
                `/societies/${societyId}/members/${selection.selected.id}/edit`,
              );
            }}
          />
        )}
        pagination={{
          page: membersQuery.data?.page ?? page,
          pageSize: membersQuery.data?.limit ?? PAGE_SIZE,
          total: membersQuery.data?.total ?? 0,
          disabled: membersQuery.isFetching || actions.pending,
          onPage: (next) => {
            setPage(next);
            selection.clearSelection();
          },
        }}
      >
        <DataGrid
          rows={members}
          columns={columns}
          getRowId={getRowId}
          selectedId={selection.selectedId}
          onSelect={selection.setSelected}
          rowActions={memberRowActions}
          loading={membersQuery.isLoading}
          loadingLabel={t("members.loading")}
          refreshing={membersQuery.isFetching && !membersQuery.isLoading}
          emptyTitle={t("members.empty")}
          emptyDescription={
            listStatus
              ? undefined
              : hasUnits
                ? t("structure.membersEmptyHint")
                : t("structure.membersNeedFlats")
          }
          emptyAction={
            hasUnits ? (
              <Link href={addHref} className={primaryActionClassName}>
                {t("members.invite")}
              </Link>
            ) : (
              <Link
                href={`/societies/${societyId}/units`}
                className={primaryActionClassName}
              >
                {t("structure.goToFlats")}
              </Link>
            )
          }
          error={
            membersQuery.isError ? (
              <QueryError
                message={
                  membersQuery.error instanceof ApiError
                    ? membersQuery.error.message
                    : t("members.loadError")
                }
                onRetry={() => void membersQuery.refetch()}
                retryLabel={t("common.retry")}
              />
            ) : undefined
          }
        />
      </ResourceListPage>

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
    </div>
  );
}