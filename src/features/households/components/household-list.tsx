"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { QueryError } from "@/components/layout/status-views";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatIndianPhone } from "@/lib/indian-phone";
import { userInitials } from "@/lib/user-initials";
import { ApiError } from "@/services/api-client";
import { fetchOwnHousehold } from "../api";
import type { HouseholdMember } from "../types";

type HouseholdListProps = {
  societyId: string;
};

export function HouseholdList({ societyId }: HouseholdListProps) {
  const { t } = useI18n();
  const router = useRouter();
  const query = useQuery({
    queryKey: ["household", societyId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchOwnHousehold(token, societyId, false);
    },
  });

  const members = query.data?.items ?? [];
  const primaryUnitId = query.data?.primaryUnitId;
  const getRowId = useCallback((row: HouseholdMember) => row.id, []);
  const selection = useResourceSelection(members, getRowId);
  const addHref = primaryUnitId
    ? `/societies/${societyId}/household/new`
    : undefined;

  const columns = useMemo<DataGridColumn<HouseholdMember>[]>(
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
              {userInitials(member.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                {member.name}
              </p>
              <p className="truncate text-xs text-muted-foreground md:hidden">
                {t(`status.${member.relationship}`)}
                {!member.isActive ? ` · ${t("status.INACTIVE")}` : ""}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "relationship",
        header: "Relationship",
        mobile: "detail",
        cell: (member) => t(`status.${member.relationship}`),
      },
      {
        id: "phone",
        header: "Phone",
        mobile: "omit",
        hideBelowMd: true,
        cell: (member) =>
          member.phone ? (
            <span className="tabular-nums text-muted-foreground">
              {formatIndianPhone(member.phone)}
            </span>
          ) : (
            "—"
          ),
      },
      {
        id: "status",
        header: "Status",
        mobile: "detail",
        cell: (member) =>
          member.isActive ? (
            <span className="text-muted-foreground">{t("status.ACTIVE")}</span>
          ) : (
            <span className="text-muted-foreground">{t("status.INACTIVE")}</span>
          ),
      },
    ],
    [t],
  );

  const selectedActive = Boolean(
    selection.selected?.isActive && selection.hasSelection,
  );

  return (
    <ResourceListPage
      title={t("work.myHousehold")}
      description={t("work.householdIntro")}
      toolbarActions={() => (
        <ResourceCrudActions
          addHref={addHref}
          addLabel={t("work.addMember")}
          canEdit={selectedActive}
          onEdit={() => {
            if (!selection.selected?.isActive) return;
            router.push(
              `/societies/${societyId}/household/${selection.selected.id}/edit`,
            );
          }}
        />
      )}
    >
      <DataGrid
        rows={members}
        columns={columns}
        getRowId={getRowId}
        selectedId={selection.selectedId}
        onSelect={selection.setSelected}
        mobileCallHref={(member) =>
          member.phone ? `tel:${member.phone}` : undefined
        }
        loading={query.isLoading}
        loadingLabel={t("work.loading")}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle={
          primaryUnitId ? t("work.noHouseholdYet") : t("dashboard.noPrimaryUnit")
        }
        emptyDescription={
          primaryUnitId
            ? t("work.noHouseholdHint")
            : t("work.noHouseholdNoUnitHint")
        }
        emptyAction={
          primaryUnitId && addHref ? (
            <Link href={addHref} className={primaryActionClassName}>
              {t("work.addMember")}
            </Link>
          ) : undefined
        }
        error={
          query.isError ? (
            <QueryError
              message={
                query.error instanceof ApiError
                  ? query.error.message
                  : t("work.loadFailed")
              }
              onRetry={() => void query.refetch()}
              retryLabel={t("common.retry")}
            />
          ) : undefined
        }
      />
    </ResourceListPage>
  );
}