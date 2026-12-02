"use client";

import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { Button, buttonVariants } from "./button";
import { cn } from "cn";

export type ActionMenuItem = {
  key: string;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "outline" | "destructive";
  disabled?: boolean;
  /** Shown outside the overflow menu on narrow screens. */
  primary?: boolean;
};

type ActionMenuProps = {
  actions: ActionMenuItem[];
  label?: string;
};

/**
 * Responsive action cluster: primary buttons stay visible; remaining actions
 * collapse into a More menu on phones so list rows stay compact.
 */
export function ActionMenu({ actions, label }: ActionMenuProps) {
  const { t } = useI18n();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const primary = actions.filter((action) => action.primary);
  const overflow = actions.filter((action) => !action.primary);
  const showOverflow = overflow.length > 0;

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

  if (actions.length === 0) return null;

  return (
    <div
      ref={rootRef}
      className="flex flex-wrap items-center justify-end gap-2"
    >
      {primary.map((action) => (
        <ActionControl
          key={action.key}
          action={action}
          onDone={() => setOpen(false)}
        />
      ))}

      <div className="hidden flex-wrap items-center justify-end gap-2 md:flex">
        {overflow.map((action) => (
          <ActionControl
            key={action.key}
            action={action}
            onDone={() => setOpen(false)}
          />
        ))}
      </div>

      {showOverflow ? (
        <div className="relative md:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={open}
            aria-haspopup="menu"
            aria-controls={menuId}
            aria-label={label ?? t("common.moreActions")}
            title={label ?? t("common.moreActions")}
            onClick={() => setOpen((value) => !value)}
          >
            <MoreHorizontal aria-hidden className="size-4" strokeWidth={2} />
          </Button>
          {open ? (
            <div
              id={menuId}
              role="menu"
              className="motion-rise absolute right-0 z-30 mt-2 min-w-44 rounded-2xl border border-border bg-card p-1.5 text-card-foreground shadow-xl"
            >
              {overflow.map((action) => (
                <MenuItem
                  key={action.key}
                  action={action}
                  onDone={() => setOpen(false)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ActionControl({
  action,
  onDone,
}: {
  action: ActionMenuItem;
  onDone: () => void;
}) {
  const variant = action.variant ?? (action.primary ? "default" : "outline");

  if (action.href) {
    return (
      <Link
        href={action.href}
        aria-disabled={action.disabled || undefined}
        className={cn(
          buttonVariants({ variant, size: "sm" }),
          action.disabled && "pointer-events-none opacity-50",
        )}
        onClick={(event) => {
          if (action.disabled) {
            event.preventDefault();
            return;
          }
          onDone();
        }}
      >
        {action.label}
      </Link>
    );
  }

  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      disabled={action.disabled}
      onClick={() => {
        if (action.disabled) return;
        action.onClick?.();
        onDone();
      }}
    >
      {action.label}
    </Button>
  );
}

function MenuItem({
  action,
  onDone,
}: {
  action: ActionMenuItem;
  onDone: () => void;
}) {
  const className = `flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
    action.variant === "destructive"
      ? "text-destructive hover:bg-destructive/10"
      : "text-foreground hover:bg-muted/70"
  } ${action.disabled ? "cursor-not-allowed opacity-50" : ""}`;

  if (action.href) {
    return (
      <Link
        role="menuitem"
        href={action.href}
        className={className}
        aria-disabled={action.disabled || undefined}
        onClick={(event) => {
          if (action.disabled) {
            event.preventDefault();
            return;
          }
          onDone();
        }}
      >
        {action.label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      className={className}
      disabled={action.disabled}
      onClick={() => {
        if (action.disabled) return;
        action.onClick?.();
        onDone();
      }}
    >
      {action.label}
    </button>
  );
}
