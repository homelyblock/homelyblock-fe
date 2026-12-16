"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness, Home, Phone } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { QueryError } from "@/components/layout/status-views";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import {
  ResourceListPage,
  toolbarControlClassName,
} from "@/components/ui/resource-list-page";
import { formatStatus } from "@/components/ui/status-tone";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { userInitials } from "@/lib/user-initials";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { deleteService, fetchServices } from "../api";
import { telHref } from "../links";
import {
  SERVICE_CATEGORIES,
  type ProviderKind,
  type ServiceCategory,
  type ServiceProvider,
} from "../types";

const PAGE_SIZE = 10;

type ActiveFilter = "active" | "inactive" | "all";

type ServicesListProps = {
  societyId: string;
  canManage: boolean;
};

function activeQueryParam(filter: ActiveFilter): boolean | undefined {
  if (filter === "active") return true;
  if (filter === "inactive") return false;
  return undefined;
}

export function ServicesList({ societyId, canManage }: ServicesListProps) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [category, setCategory] = useState<ServiceCategory | "">("");
  const [providerKind, setProviderKind] = useState<ProviderKind | "">("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("active");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const search = debouncedQuery.length > 0 ? debouncedQuery : undefined;
  const filtersActive = Boolean(
    category ||
      providerKind ||
      search ||
      (canManage && activeFilter !== "active"),
  );

  const listQuery = useQuery({
    queryKey: [
      "services",
      societyId,
      category || "all",
      providerKind || "all-kinds",
      canManage ? activeFilter : "active",
      search ?? "",
      page,
    ],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchServices(token, societyId, {
        category: category || undefined,
        providerKind: providerKind || undefined,
        active: canManage ? activeQueryParam(activeFilter) : true,
        q: search,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const items = listQuery.data?.items ?? [];
  const getRowId = useCallback((provider: ServiceProvider) => provider.id, []);
  const { selected, selectedId, setSelected, clearSelection, hasSelection } =
    useResourceSelection(items, getRowId);

  const addHref = canManage
    ? `/societies/${societyId}/services/new`
    : undefined;

  async function refreshList() {
    await queryClient.invalidateQueries({ queryKey: ["services", societyId] });
  }

  function resetToFirstPage() {
    setPage(1);
    clearSelection();
  }

  const columns = useMemo<DataGridColumn<ServiceProvider>[]>(
    () => [
      {
        id: "name",
        header: "Provider",
        mobile: "primary",
        cell: (provider) => {
          const initials = userInitials(provider.name);
          const isStaff = provider.providerKind === "HOUSEHOLD_STAFF";
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={
                  isStaff
                    ? "hidden size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--theme-info)_18%,transparent)] text-[11px] font-semibold tracking-wide text-foreground md:inline-flex"
                    : "hidden size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--primary)_16%,transparent)] text-[11px] font-semibold tracking-wide text-foreground md:inline-flex"
                }
                aria-hidden
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {provider.name}
                </p>
                {provider.contactPerson ? (
                  <p className="hidden truncate text-xs text-muted-foreground md:block">
                    {provider.contactPerson}
                  </p>
                ) : null}
              </div>
            </div>
          );
        },
      },
      {
        id: "kind",
        header: "Kind",
        mobile: "detail",
        cell: (provider) => {
          const isStaff = provider.providerKind === "HOUSEHOLD_STAFF";
          const Icon = isStaff ? Home : BriefcaseBusiness;
          return (
            <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/30 px-2 py-0.5 text-foreground md:gap-1.5 md:rounded-none md:border-0 md:bg-transparent md:px-0 md:py-0">
              <Icon
                aria-hidden
                className="size-3.5 shrink-0 text-muted-foreground"
                strokeWidth={2.25}
              />
              <span className="text-xs md:text-sm">
                {formatStatus(provider.providerKind ?? "VENDOR")}
              </span>
            </span>
          );
        },
      },
      {
        id: "category",
        header: "Category",
        mobile: "detail",
        cell: (provider) => (
          <Badge tone="neutral">{formatStatus(provider.category)}</Badge>
        ),
      },
      {
        id: "phone",
        header: "Phone",
        hideBelowMd: true,
        /** Call action is already on the mobile row. */
        mobile: "omit",
        cell: (provider) => (
          <a
            href={telHref(provider.phone)}
            className="inline-flex items-center gap-1.5 text-foreground underline-offset-4 hover:underline"
            onClick={(event) => event.stopPropagation()}
          >
            <Phone
              aria-hidden
              className="size-3.5 shrink-0 text-muted-foreground"
              strokeWidth={2.25}
            />
            <span className="tabular-nums">{provider.phone}</span>
          </a>
        ),
      },
      {
        id: "status",
        header: "Status",
        hideBelowMd: true,
        mobile: "detail",
        cell: (provider) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge value={provider.verificationStatus} />
            <Badge tone={provider.isActive ? "success" : "neutral"}>
              {provider.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <ResourceListPage
        title={t("work.servicesTitle")}
        description={t("work.servicesHelp")}
        search={{
          value: query,
          onChange: (value) => {
            setQuery(value);
            resetToFirstPage();
          },
          placeholder: "Search",
          label: "Search providers",
        }}
        filters={
          <>
            <select
              aria-label="Kind"
              value={providerKind}
              onChange={(event) => {
                setProviderKind(event.target.value as ProviderKind | "");
                resetToFirstPage();
              }}
              className={toolbarControlClassName}
            >
              <option value="">All kinds</option>
              <option value="VENDOR">Vendor</option>
              <option value="HOUSEHOLD_STAFF">Household staff</option>
            </select>
            <select
              aria-label="Category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as ServiceCategory | "");
                resetToFirstPage();
              }}
              className={toolbarControlClassName}
            >
              <option value="">{t("work.allCategories")}</option>
              {SERVICE_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {formatStatus(value)}
                </option>
              ))}
            </select>
            {canManage ? (
              <select
                aria-label="Status"
                value={activeFilter}
                onChange={(event) => {
                  setActiveFilter(event.target.value as ActiveFilter);
                  resetToFirstPage();
                }}
                className={toolbarControlClassName}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="all">All statuses</option>
              </select>
            ) : null}
          </>
        }
        toolbarActions={({ mobileFiltersButton }) => (
          <ResourceCrudActions
            addHref={addHref}
            addLabel={t("work.addProvider")}
            afterAdd={mobileFiltersButton}
            canView={hasSelection}
            canEdit={canManage && hasSelection}
            canDelete={canManage && hasSelection}
            pending={pending}
            onView={() => {
              if (!selected) return;
              router.push(`/societies/${societyId}/services/${selected.id}`);
            }}
            onEdit={
              canManage
                ? () => {
                    if (!selected) return;
                    router.push(
                      `/societies/${societyId}/services/${selected.id}/edit`,
                    );
                  }
                : undefined
            }
            onDelete={
              canManage
                ? () => {
                    setActionError(null);
                    setConfirmDelete(true);
                  }
                : undefined
            }
          />
        )}
        pagination={{
          page: listQuery.data?.page ?? page,
          pageSize: listQuery.data?.limit ?? PAGE_SIZE,
          total: listQuery.data?.total ?? 0,
          disabled: listQuery.isFetching || pending,
          onPage: (next) => {
            setPage(next);
            clearSelection();
          },
        }}
      >
        {actionError ? (
          <p className="text-sm text-destructive" role="alert">
            {actionError}
          </p>
        ) : null}

        <DataGrid
          rows={items}
          columns={columns}
          getRowId={getRowId}
          selectedId={selectedId}
          onSelect={setSelected}
          mobileCallHref={(provider) => telHref(provider.phone)}
          loading={listQuery.isLoading}
          loadingLabel={t("work.loading")}
          refreshing={listQuery.isFetching && !listQuery.isLoading}
          emptyTitle={
            filtersActive ? t("work.noServicesFiltered") : t("work.noServicesYet")
          }
          emptyDescription={
            filtersActive
              ? t("work.noServicesFilteredHint")
              : canManage
                ? t("work.noServicesYetHint")
                : undefined
          }
          emptyAction={
            canManage && addHref ? (
              <Link href={addHref} className={primaryActionClassName}>
                {t("work.addProvider")}
              </Link>
            ) : undefined
          }
          error={
            listQuery.isError ? (
              <QueryError
                message={
                  listQuery.error instanceof ApiError
                    ? listQuery.error.message
                    : t("work.loadFailed")
                }
                onRetry={() => void listQuery.refetch()}
                retryLabel={t("common.retry")}
              />
            ) : undefined
          }
        />
      </ResourceListPage>

      <ConfirmDialog
        open={confirmDelete && Boolean(selected)}
        title={selected ? `Delete ${selected.name}?` : "Delete provider?"}
        description="Removes this provider from the active directory. You can find it again with Status → Inactive."
        confirmLabel="Delete"
        pending={pending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          const target = selected;
          setConfirmDelete(false);
          if (!target || !canManage) return;
          guard(async () => {
            try {
              const token = await getBrowserAccessToken();
              if (!token) {
                throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
              }
              await deleteService(token, target.id);
              clearSelection();
              await refreshList();
            } catch (error) {
              setActionError(
                error instanceof ApiError
                  ? error.message
                  : "Unable to delete provider.",
              );
            }
          });
        }}
      />
    </>
  );
}
