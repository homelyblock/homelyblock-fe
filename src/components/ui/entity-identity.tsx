import type { ReactNode } from "react";
import { userInitials } from "@/lib/user-initials";

type PersonAvatarProps = {
  name: string;
  email?: string | null;
  size?: "sm" | "md";
};

/** Soft sage initials chip for people and similar entities. */
export function PersonAvatar({ name, email, size = "sm" }: PersonAvatarProps) {
  const initials = userInitials(name === email ? null : name, email);
  const sizeClass =
    size === "sm"
      ? "size-9 text-[11px]"
      : "size-10 text-xs sm:size-11 sm:text-[13px]";

  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--theme-primary)_18%,var(--theme-border))] bg-[var(--theme-sage)] font-semibold tracking-wide text-[var(--theme-primary)] ${sizeClass}`}
    >
      {initials}
    </span>
  );
}

type EntityIdentityProps = {
  title: string;
  subtitle?: ReactNode;
  meta?: ReactNode;
  email?: string | null;
  showAvatar?: boolean;
  trailing?: ReactNode;
};

/**
 * Compact identity block used by Members-style list rows:
 * avatar + title/meta on the left, actions top-right on the same row.
 */
export function EntityIdentity({
  title,
  subtitle,
  meta,
  email,
  showAvatar = true,
  trailing,
}: EntityIdentityProps) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {showAvatar ? <PersonAvatar name={title} email={email} /> : null}
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
          {title}
        </p>
        {subtitle ? (
          <div className="truncate text-xs text-muted-foreground sm:text-sm">
            {subtitle}
          </div>
        ) : null}
        {meta ? (
          <div className="flex flex-wrap items-center gap-1 pt-0.5">{meta}</div>
        ) : null}
      </div>
      {trailing ? (
        <div className="-mr-0.5 -mt-0.5 flex shrink-0 items-start justify-end gap-1.5">
          {trailing}
        </div>
      ) : null}
    </div>
  );
}
