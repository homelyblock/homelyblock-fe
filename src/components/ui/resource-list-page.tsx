"use client";

import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ListPager } from "@/components/ui/list-pager";
import { Button } from "@/components/ui/button";
import { toolbarControlClassName } from "@/components/ui/control";
import { cn } from "cn";

export type ResourceListSearch = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
};

export type ResourceListPagination = {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  disabled?: boolean;
};

export type ResourceListToolbarHelpers = {
  /** Mobile filter icon — place after Add via ResourceCrudActions `afterAdd`. */
  mobileFiltersButton: ReactNode | null;
};

export type ResourceListPageProps = {
  title?: string;
  description?: string;
  /** Skip page hero — for embedding inside dashboards / tabs. */
  embedded?: boolean;
  search?: ResourceListSearch;
  /** Compact filters in the sticky toolbar row (selects, etc.). */
  filters?: ReactNode;
  /** CRUD cluster. Pass a render fn to place the mobile filters button after Add. */
  toolbarActions?: ReactNode | ((helpers: ResourceListToolbarHelpers) => ReactNode);
  pagination?: ResourceListPagination;
  children: ReactNode;
  className?: string;
};

/**
 * Shared CRUD list shell with a sticky one-row toolbar.
 * Mobile: flexible search, then Add → filter icon → more; filters open full-width below.
 * Desktop: filters sit inline beside search.
 */
export function ResourceListPage({
  title,
  description,
  embedded = false,
  search,
  filters,
  toolbarActions,
  pagination,
  children,
  className,
}: ResourceListPageProps) {
  const showToolbar = Boolean(search || filters || toolbarActions);
  const showHeader = Boolean(title) && !embedded;
  const filtersId = useId();
  const filtersRef = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (!filtersOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!filtersRef.current?.contains(event.target as Node)) {
        setFiltersOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setFiltersOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [filtersOpen]);

  const mobileFiltersButton = filters ? (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-9 min-h-9 w-9 max-h-9 shrink-0 px-0 [&_svg]:size-3.5"
      aria-expanded={filtersOpen}
      aria-controls={filtersId}
      aria-label="Filters"
      onClick={() => setFiltersOpen((open) => !open)}
    >
      <SlidersHorizontal
        aria-hidden
        className="size-3.5"
        strokeWidth={2.25}
      />
    </Button>
  ) : null;

  const resolvedActions =
    typeof toolbarActions === "function"
      ? toolbarActions({ mobileFiltersButton })
      : toolbarActions;

  return (
    <div className={cn(embedded ? "space-y-3" : "module-stack", className)}>
      {showHeader && title ? (
        <PageHeader title={title} description={description} />
      ) : null}

      {showToolbar ? (
        <div
          ref={filtersRef}
          className={cn(
            "z-20 -mx-1 border-b border-border/60 bg-background/95 px-1 py-2 backdrop-blur",
            "supports-[backdrop-filter]:bg-background/85",
            embedded ? "sticky top-0" : "sticky top-14",
          )}
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            {search ? (
              <label className="relative min-w-0 flex-1 md:w-48 md:max-w-xs md:flex-none">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={2.25}
                />
                <input
                  type="search"
                  value={search.value}
                  onChange={(event) => search.onChange(event.target.value)}
                  placeholder={search.placeholder ?? "Search"}
                  aria-label={search.label ?? search.placeholder ?? "Search"}
                  className={cn(
                    toolbarControlClassName,
                    "h-9 min-h-9 max-h-9 w-full min-w-0 pl-8",
                  )}
                />
              </label>
            ) : (
              <div className="min-w-0 flex-1 md:hidden" aria-hidden />
            )}

            {filters ? (
              <div className="hidden items-center gap-2 md:flex">{filters}</div>
            ) : null}

            <div className="hidden min-w-2 flex-1 md:block" aria-hidden />

            {resolvedActions}

            {/* Fallback when toolbarActions is not a render fn */}
            {typeof toolbarActions !== "function" && mobileFiltersButton ? (
              <div className="md:hidden">{mobileFiltersButton}</div>
            ) : null}
          </div>

          {filters && filtersOpen ? (
            <div
              id={filtersId}
              role="dialog"
              aria-label="List filters"
              className="mt-2 w-full max-w-full space-y-2 rounded-xl border border-border bg-card p-3 shadow-sm md:hidden"
            >
              <div className="flex w-full max-w-full flex-col gap-2 overflow-x-hidden [&_select]:w-full [&_select]:max-w-full">
                {filters}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="min-h-0">{children}</div>

      {pagination ? (
        <ListPager
          page={pagination.page}
          pageSize={pagination.pageSize}
          total={pagination.total}
          disabled={pagination.disabled}
          onPage={pagination.onPage}
        />
      ) : null}
    </div>
  );
}

export { toolbarControlClassName };
