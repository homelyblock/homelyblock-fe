"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Eye, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

export type ResourceCrudActionsProps = {
  addHref?: string;
  addLabel?: string;
  canView?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  pending?: boolean;
  className?: string;
  /** Mobile-only control rendered right after Add (e.g. filters icon). */
  afterAdd?: ReactNode;
};

const actionBtn =
  "h-9 min-h-9 gap-1.5 border px-2.5 text-sm md:h-8 md:min-h-8 md:px-2.5 [&_svg]:size-3.5";

/** Soft, role-colored action surfaces that match theme tokens. */
const addTone = cn(
  buttonVariants({ size: "sm" }),
  actionBtn,
  "border-transparent",
);

/** Mobile icon buttons — match search bar height (h-9), ignore Button `sm` h-11. */
const mobileIconBtn =
  "h-9 min-h-9 w-9 max-h-9 shrink-0 px-0 md:hidden [&_svg]:size-3.5";

const viewTone = cn(
  actionBtn,
  "border-[color-mix(in_srgb,var(--theme-info)_35%,transparent)]",
  "bg-[color-mix(in_srgb,var(--theme-info)_12%,var(--theme-surface))]",
  "text-[var(--theme-info)]",
  "hover:bg-[color-mix(in_srgb,var(--theme-info)_20%,var(--theme-surface))]",
  "focus-visible:border-[var(--theme-info)] focus-visible:ring-[color-mix(in_srgb,var(--theme-info)_30%,transparent)]",
);

const editTone = cn(
  actionBtn,
  "border-[color-mix(in_srgb,var(--theme-warning)_40%,transparent)]",
  "bg-[color-mix(in_srgb,var(--theme-warning)_14%,var(--theme-surface))]",
  "text-[color-mix(in_srgb,var(--theme-warning)_75%,var(--foreground))]",
  "hover:bg-[color-mix(in_srgb,var(--theme-warning)_24%,var(--theme-surface))]",
  "focus-visible:border-[var(--theme-warning)] focus-visible:ring-[color-mix(in_srgb,var(--theme-warning)_30%,transparent)]",
);

const deleteTone = cn(
  actionBtn,
  "border-[color-mix(in_srgb,var(--theme-danger)_35%,transparent)]",
  "bg-[color-mix(in_srgb,var(--theme-danger)_12%,var(--theme-surface))]",
  "text-[var(--theme-danger)]",
  "hover:bg-[color-mix(in_srgb,var(--theme-danger)_22%,var(--theme-surface))]",
);

/**
 * Standard Add / View / Edit / Delete toolbar cluster with role colors + icons.
 * Mobile: Add stays visible; View/Edit/Delete collapse into a More menu so the
 * toolbar fits one fixed row without horizontal scroll.
 */
export function ResourceCrudActions({
  addHref,
  addLabel = "Add",
  canView = false,
  canEdit = false,
  canDelete = false,
  onView,
  onEdit,
  onDelete,
  pending = false,
  className,
  afterAdd,
}: ResourceCrudActionsProps) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const overflowItems = [
    onView
      ? {
          key: "view",
          label: "View",
          icon: Eye,
          disabled: !canView || pending,
          onClick: onView,
          className: "text-[var(--theme-info)]",
        }
      : null,
    onEdit
      ? {
          key: "edit",
          label: "Edit",
          icon: Pencil,
          disabled: !canEdit || pending,
          onClick: onEdit,
          className:
            "text-[color-mix(in_srgb,var(--theme-warning)_75%,var(--foreground))]",
        }
      : null,
    onDelete
      ? {
          key: "delete",
          label: "Delete",
          icon: Trash2,
          disabled: !canDelete || pending,
          onClick: onDelete,
          className: "text-[var(--theme-danger)]",
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    icon: typeof Eye;
    disabled: boolean;
    onClick: () => void;
    className: string;
  }>;

  return (
    <div
      ref={rootRef}
      className={cn("relative flex shrink-0 items-center gap-1.5", className)}
    >
      {addHref ? (
        <Link
          href={addHref}
          aria-label={addLabel}
          title={addLabel}
          className={cn(addTone, "h-9 min-h-9 w-9 px-0 md:w-auto md:px-2.5")}
        >
          <Plus aria-hidden strokeWidth={2.25} />
          <span className="hidden md:inline">{addLabel}</span>
        </Link>
      ) : null}
      {afterAdd ? <div className="contents md:hidden">{afterAdd}</div> : null}

      {/* Desktop: full labeled actions */}
      <div className="hidden items-center gap-1.5 md:flex">
        {onView ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={viewTone}
            disabled={!canView || pending}
            onClick={onView}
          >
            <Eye aria-hidden strokeWidth={2.25} />
            <span>View</span>
          </Button>
        ) : null}
        {onEdit ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={editTone}
            disabled={!canEdit || pending}
            onClick={onEdit}
          >
            <Pencil aria-hidden strokeWidth={2.25} />
            <span>Edit</span>
          </Button>
        ) : null}
        {onDelete ? (
          <Button
            type="button"
            size="sm"
            variant="destructive"
            className={deleteTone}
            disabled={!canDelete || pending}
            onClick={onDelete}
          >
            <Trash2 aria-hidden strokeWidth={2.25} />
            <span>Delete</span>
          </Button>
        ) : null}
      </div>

      {/* Mobile: overflow menu for View / Edit / Delete */}
      {overflowItems.length > 0 ? (
        <div className="md:hidden">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={mobileIconBtn}
            aria-expanded={open}
            aria-haspopup="menu"
            aria-controls={menuId}
            aria-label="More actions"
            disabled={pending}
            onClick={() => setOpen((value) => !value)}
          >
            <MoreHorizontal aria-hidden className="size-4" strokeWidth={2.25} />
          </Button>
          {open ? (
            <div
              id={menuId}
              role="menu"
              className="absolute right-0 z-30 mt-1.5 min-w-40 rounded-xl border border-border bg-card p-1 shadow-xl"
            >
              {overflowItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors",
                      "hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-40",
                      item.className,
                    )}
                    onClick={() => {
                      if (item.disabled) return;
                      item.onClick();
                      setOpen(false);
                    }}
                  >
                    <Icon aria-hidden className="size-3.5" strokeWidth={2.25} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
