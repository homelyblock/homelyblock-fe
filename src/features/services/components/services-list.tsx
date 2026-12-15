"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  EmptyState,
  LoadingSkeleton,
  QueryError,
} from "@/components/layout/status-views";
import {
  checkboxClassName,
  checkboxFieldClassName,
  filterControlClassName,
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/ui/control";
import { ListPager } from "@/components/ui/list-pager";
import { formatStatus } from "@/components/ui/status-tone";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { fetchServices } from "../api";
import { telHref, whatsappHref } from "../links";
import { SERVICE_CATEGORIES, type ServiceCategory } from "../types";

const PAGE_SIZE = 20;

type ServicesListProps = {
  societyId: string;
  canManage: boolean;
};

export function ServicesList({ societyId, canManage }: ServicesListProps) {
  const { t } = useI18n();
  const [category, setCategory] = useState<ServiceCategory | "">("");
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const search = debouncedQuery.length > 0 ? debouncedQuery : undefined;
  const filtersActive = Boolean(category || search || (canManage && showInactive));

  const listQuery = useQuery({
    queryKey: [
      "services",
      societyId,
      category || "all",
      canManage && showInactive ? "inactive" : "active",
      search ?? "",
      page,
    ],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchServices(token, societyId, {
        category: category || undefined,
        active: canManage ? (showInactive ? undefined : true) : true,
        q: search,
        page,
        limit: PAGE_SIZE,
      });
    },
  });

  const items = listQuery.data?.items ?? [];

  return (
    <div className="module-stack">
      <PageHeader
        title={t("work.servicesTitle")}
        description={t("work.servicesHelp")}
        actions={
          canManage ? (
            <Link
              href={`/societies/${societyId}/services/new`}
              className={primaryActionClassName}
            >
              {t("work.addProvider")}
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search by name"
          aria-label="Search providers"
          className={`${filterControlClassName} min-w-[12rem] flex-1`}
        />
        <select
          aria-label="Category filter"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value as ServiceCategory | "");
            setPage(1);
          }}
          className={filterControlClassName}
        >
          <option value="">{t("work.allCategories")}</option>
          {SERVICE_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {formatStatus(value)}
            </option>
          ))}
        </select>
        {canManage ? (
          <label className={checkboxFieldClassName}>
            <input
              type="checkbox"
              className={checkboxClassName}
              checked={showInactive}
              onChange={(event) => {
                setShowInactive(event.target.checked);
                setPage(1);
              }}
            />
            Include inactive
          </label>
        ) : null}
      </div>

      {listQuery.isLoading ? (
        <LoadingSkeleton label={t("work.loading")} variant="list" />
      ) : null}
      {listQuery.isError ? (
        <QueryError
          message={
            listQuery.error instanceof ApiError
              ? listQuery.error.message
              : t("work.loadFailed")
          }
          onRetry={() => void listQuery.refetch()}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {!listQuery.isLoading && !listQuery.isError && items.length === 0 ? (
        <EmptyState
          title={
            filtersActive ? t("work.noServicesFiltered") : t("work.noServicesYet")
          }
          description={
            filtersActive
              ? t("work.noServicesFilteredHint")
              : canManage
                ? t("work.noServicesYetHint")
                : undefined
          }
          action={
            canManage ? (
              <Link
                href={`/societies/${societyId}/services/new`}
                className={primaryActionClassName}
              >
                {t("work.addProvider")}
              </Link>
            ) : undefined
          }
        />
      ) : null}

      {items.length > 0 ? (
      <ul className="module-list">
        {items.map((provider) => {
          const whatsapp = provider.whatsappNumber
            ? whatsappHref(provider.whatsappNumber)
            : null;
          const detailHref = `/societies/${societyId}/services/${provider.id}`;
          return (
            <li key={provider.id}>
              <div className="list-row flex items-start justify-between gap-2.5 px-3 py-2.5 sm:px-3.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <Link
                    href={detailHref}
                    className="text-sm font-semibold tracking-tight text-foreground underline-offset-4 hover:underline sm:text-base"
                  >
                    {provider.name}
                  </Link>
                  <p className="text-sm text-muted-foreground capitalize">
                    {formatStatus(provider.providerKind ?? "VENDOR")}
                    {" · "}
                    {formatStatus(provider.category)}
                    {provider.verificationStatus
                      ? ` · ${formatStatus(provider.verificationStatus)}`
                      : ""}
                    {!provider.isActive ? " · Inactive" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                  <Link href={detailHref} className={secondaryActionClassName}>
                    {t("common.view")}
                  </Link>
                  <a
                    href={telHref(provider.phone)}
                    className={secondaryActionClassName}
                  >
                    Call
                  </a>
                  {whatsapp ? (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className={secondaryActionClassName}
                    >
                      WhatsApp
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      ) : null}
      <ListPager
        page={listQuery.data?.page ?? page}
        pageSize={listQuery.data?.limit ?? PAGE_SIZE}
        total={listQuery.data?.total ?? 0}
        disabled={listQuery.isFetching}
        onPage={setPage}
      />
    </div>
  );
}
