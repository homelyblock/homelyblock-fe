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
 * collapse into a compact More menu on phones so list rows stay dense.
 */
export function ActionMenu({ actions, label }: ActionMenuProps) {
  const { t } = useI18n();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const primary = actions.filter((action) => action.primary);
  const overflow = actions.filter((action) => !action.primary);
  /** One leftover action is shown inline instead of a single-item More menu. */
  const soleOverflow =
    primary.length === 0 && overflow.length === 1 ? overflow[0] : null;
  const menuItems = soleOverflow ? [] : overflow;
  const showOverflow = menuItems.length > 0;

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
      className="flex shrink-0 flex-wrap items-start justify-end gap-1.5"
    >
      {primary.map((action) => (
        <ActionControl
          key={action.key}
          action={action}
          onDone={() => setOpen(false)}
        />
      ))}
      {soleOverflow ? (
        <ActionControl
          key={soleOverflow.key}
          action={soleOverflow}
          onDone={() => setOpen(false)}
        />
      ) : null}

      <div className="hidden flex-wrap items-start justify-end gap-1.5 md:flex">
        {menuItems.map((action) => (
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
            size="icon-sm"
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
              className="motion-rise absolute right-0 z-30 mt-1.5 min-w-40 rounded-xl border border-border bg-card p-1 text-card-foreground shadow-xl"
            >
              {menuItems.map((action) => (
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

function isAppPath(href: string) {
  return href.startsWith("/") && !href.startsWith("//");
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
    const className = cn(
      buttonVariants({ variant, size: "sm" }),
      action.disabled && "pointer-events-none opacity-50",
    );
    if (!isAppPath(action.href)) {
      return (
        <a
          href={action.href}
          aria-disabled={action.disabled || undefined}
          className={className}
          target={action.href.startsWith("http") ? "_blank" : undefined}
          rel={action.href.startsWith("http") ? "noreferrer" : undefined}
          onClick={(event) => {
            if (action.disabled) {
              event.preventDefault();
              return;
            }
            onDone();
          }}
        >
          {action.label}
        </a>
      );
    }
    return (
      <Link
        href={action.href}
        aria-disabled={action.disabled || undefined}
        className={className}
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
  const className = `flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
    action.variant === "destructive"
      ? "text-destructive hover:bg-destructive/10"
      : "text-foreground hover:bg-muted/70"
  } ${action.disabled ? "cursor-not-allowed opacity-50" : ""}`;

  if (action.href) {
    if (!isAppPath(action.href)) {
      return (
        <a
          role="menuitem"
          href={action.href}
          className={className}
          aria-disabled={action.disabled || undefined}
          target={action.href.startsWith("http") ? "_blank" : undefined}
          rel={action.href.startsWith("http") ? "noreferrer" : undefined}
          onClick={(event) => {
            if (action.disabled) {
              event.preventDefault();
              return;
            }
            onDone();
          }}
        >
          {action.label}
        </a>
      );
    }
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
