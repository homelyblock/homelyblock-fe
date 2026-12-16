"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { useState } from "react";
import { Check, ChevronDown, LoaderCircle, Phone } from "lucide-react";
import { cn } from "cn";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import {
  EmptyState,
  LoadingSkeleton,
} from "@/components/layout/status-views";

export type DataGridColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Prefer hiding dense secondary columns on narrow screens (desktop table). */
  hideBelowMd?: boolean;
  /**
   * Mobile chat-list layout:
   * - primary: main row content (defaults to first column)
   * - detail: shown only when the row is expanded
   * - omit: never shown on mobile
   */
  mobile?: "primary" | "detail" | "omit";
};

export type DataGridProps<T> = {
  rows: T[];
  columns: DataGridColumn<T>[];
  getRowId: (row: T) => string;
  /** Optional per-row overflow actions (prefer toolbar selection when possible). */
  rowActions?: (row: T) => ActionMenuItem[];
  /** Single-select highlight for toolbar CRUD actions. */
  selectedId?: string | null;
  onSelect?: (row: T | null) => void;
  loading?: boolean;
  loadingLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  error?: ReactNode;
  /** Soft busy state while refetching (keeps previous rows visible). */
  refreshing?: boolean;
  actionsLabel?: string;
  /** Scroll the grid body so the page toolbar can stay sticky. */
  maxHeightClassName?: string;
  /** Instagram-style mobile rows: name + call; details behind expand. */
  mobileCallHref?: (row: T) => string | undefined;
};

/**
 * Modern selectable data table for directory modules.
 * Desktop: dense grid with sticky header.
 * Phone: chat-list rows (name + call) with expandable details.
 */
export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  rowActions,
  selectedId = null,
  onSelect,
  loading = false,
  loadingLabel = "Loading…",
  emptyTitle = "Nothing here yet",
  emptyDescription,
  emptyAction,
  error,
  refreshing = false,
  actionsLabel = "Actions",
  maxHeightClassName = "max-h-[min(28rem,60vh)] md:max-h-[min(36rem,65vh)]",
  mobileCallHref,
}: DataGridProps<T>) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (loading) {
    return <LoadingSkeleton label={loadingLabel} variant="list" />;
  }

  if (error) return <>{error}</>;

  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const selectable = Boolean(onSelect);
  const primaryColumn =
    columns.find((column) => column.mobile === "primary") ?? columns[0];
  const detailColumns = columns.filter((column) => {
    if (column.mobile === "omit") return false;
    if (column.mobile === "primary") return false;
    if (column === primaryColumn) return false;
    return column.mobile === "detail" || column.mobile == null;
  });

  function selectRow(row: T) {
    if (!onSelect) return;
    const id = getRowId(row);
    onSelect(selectedId === id ? null : row);
  }

  function onRowKeyDown(event: KeyboardEvent, row: T) {
    if (!selectable) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectRow(row);
    }
  }

  function toggleExpanded(id: string) {
    setExpandedId((current) => (current === id ? null : id));
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_1px_0_oklch(0_0_0/0.04)]",
        refreshing && "opacity-90",
      )}
      aria-busy={refreshing || undefined}
    >
      {refreshing ? (
        <div
          className="absolute top-2 right-2 z-20 inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/95 px-2 py-1 text-[11px] font-medium text-muted-foreground shadow-sm"
          role="status"
        >
          <LoaderCircle
            aria-hidden
            className="size-3.5 animate-spin"
            strokeWidth={2.25}
          />
          Updating…
        </div>
      ) : null}
      <div className={cn("overflow-auto", maxHeightClassName)}>
        <div className="hidden md:block">
          <table className="w-full min-w-[44rem] border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-border/60 bg-[color-mix(in_oklch,var(--theme-table-header)_92%,transparent)] backdrop-blur-sm">
                {selectable ? (
                  <th
                    scope="col"
                    className="w-10 px-3 py-2.5"
                    aria-label="Select"
                  />
                ) : null}
                {columns.map((column) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={cn(
                      "px-3 py-2.5 text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase",
                      column.hideBelowMd && "hidden lg:table-cell",
                      column.className,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
                {rowActions ? (
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase"
                  >
                    {actionsLabel}
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const id = getRowId(row);
                const selected = selectedId === id;
                const actions = rowActions?.(row) ?? [];
                return (
                  <tr
                    key={id}
                    tabIndex={selectable ? 0 : undefined}
                    aria-selected={selectable ? selected : undefined}
                    onClick={() => selectRow(row)}
                    onKeyDown={(event) => onRowKeyDown(event, row)}
                    className={cn(
                      "group border-b border-border/40 transition-colors last:border-b-0",
                      selectable && "cursor-pointer",
                      selected
                        ? "bg-primary/[0.09] shadow-[inset_3px_0_0_0_var(--primary)]"
                        : index % 2 === 1
                          ? "bg-muted/15 hover:bg-muted/35"
                          : "hover:bg-muted/30",
                    )}
                  >
                    {selectable ? (
                      <td className="px-3 py-2.5 align-middle">
                        <span
                          className={cn(
                            "inline-flex size-4 items-center justify-center rounded-full border transition-colors",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border/80 bg-background text-transparent group-hover:border-primary/40",
                          )}
                          aria-hidden
                        >
                          <Check className="size-2.5 stroke-[3]" />
                        </span>
                      </td>
                    ) : null}
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn(
                          "px-3 py-2.5 align-middle",
                          column.hideBelowMd && "hidden lg:table-cell",
                          column.className,
                        )}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                    {rowActions ? (
                      <td
                        className="px-3 py-2.5 align-middle"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex justify-end">
                          <ActionMenu actions={actions} />
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <ul className="divide-y divide-border/50 md:hidden" role="listbox">
          {rows.map((row) => {
            const id = getRowId(row);
            const selected = selectedId === id;
            const expanded = expandedId === id;
            const callHref = mobileCallHref?.(row);
            const actions = rowActions?.(row) ?? [];
            const hasDetails =
              detailColumns.length > 0 || actions.length > 0;

            return (
              <li key={id}>
                <div
                  role="option"
                  aria-selected={selected}
                  aria-expanded={hasDetails ? expanded : undefined}
                  className={cn(
                    "transition-colors",
                    selected
                      ? "bg-primary/[0.09] shadow-[inset_3px_0_0_0_var(--primary)]"
                      : "active:bg-muted/30",
                  )}
                >
                  <div className="flex items-center gap-2.5 px-3 py-2.5">
                    {selectable ? (
                      <button
                        type="button"
                        className="shrink-0 rounded-full p-0.5"
                        aria-label={selected ? "Deselect" : "Select"}
                        onClick={() => selectRow(row)}
                      >
                        <span
                          className={cn(
                            "inline-flex size-4 items-center justify-center rounded-full border",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-transparent",
                          )}
                          aria-hidden
                        >
                          <Check className="size-2.5 stroke-[3]" />
                        </span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        selectRow(row);
                        if (hasDetails) toggleExpanded(id);
                      }}
                    >
                      <div className="min-w-0 text-sm font-semibold text-foreground [&_p]:truncate">
                        {primaryColumn?.cell(row)}
                      </div>
                    </button>

                    {callHref ? (
                      <a
                        href={callHref}
                        aria-label="Call"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--theme-info)_14%,transparent)] text-[var(--theme-info)]"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Phone
                          aria-hidden
                          className="size-4"
                          strokeWidth={2.25}
                        />
                      </a>
                    ) : null}

                    {hasDetails ? (
                      <button
                        type="button"
                        aria-label={expanded ? "Hide details" : "Show details"}
                        aria-expanded={expanded}
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted/60"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleExpanded(id);
                          if (!selected) selectRow(row);
                        }}
                      >
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            "size-4 transition-transform",
                            expanded && "rotate-180",
                          )}
                          strokeWidth={2.25}
                        />
                      </button>
                    ) : null}
                  </div>

                  {expanded && hasDetails ? (
                    <div
                      className={cn(
                        "border-t border-border/40 px-3 pt-1.5 pb-2.5",
                        selectable && "pl-[calc(0.75rem+1rem+0.625rem)]",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        {detailColumns.map((column) => (
                          <div
                            key={column.id}
                            className="inline-flex max-w-full items-center text-xs text-muted-foreground [&_a]:text-xs [&_span]:text-xs"
                          >
                            <span className="sr-only">{column.header}: </span>
                            {column.cell(row)}
                          </div>
                        ))}
                      </div>
                      {actions.length > 0 ? (
                        <div
                          className="mt-2"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <ActionMenu actions={actions} />
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
