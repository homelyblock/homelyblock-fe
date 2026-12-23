"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { useViewportHidden } from "@/components/layout/use-viewport-hidden";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { societyIdFromPath } from "@/features/notifications/present";
import { isSocietyAppPath } from "@/features/shell/society-nav-events";
import { LanguageSwitcher } from "@/i18n/language-switcher";
import { AccountMenu } from "./account-menu";
import { AppLogo } from "./app-logo";
import { Breadcrumbs } from "./breadcrumbs";
import { SocietyContextLabel } from "./society-context-label";
import { SocietyNavTrigger } from "./society-nav-trigger";

type TopBarProps = {
  email?: string | null;
  displayName?: string | null;
  signOutReturnTo?: "/sign-in" | "/admin/sign-in";
  isPlatformOwner?: boolean;
};

export function TopBar({
  email,
  displayName,
  signOutReturnTo = "/sign-in",
  isPlatformOwner = false,
}: TopBarProps) {
  const pathname = usePathname();
  const crumbsRef = useRef<HTMLDivElement>(null);
  useViewportHidden(crumbsRef, "mobile");
  const label = displayName || email || "Account";
  const societyApp = isSocietyAppPath(pathname);
  const societyId = societyIdFromPath(pathname);

  return (
    <header className="app-chrome sticky top-0 z-30 border-b border-border pt-[env(safe-area-inset-top)] text-[var(--theme-top-nav-text)]">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {societyApp ? <SocietyNavTrigger /> : null}
          <div className="min-w-0">
            <AppLogo />
          </div>
          {societyApp ? <SocietyContextLabel /> : null}
        </div>
        <div ref={crumbsRef} className="hidden min-w-0 flex-1 md:block">
          <Breadcrumbs />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-1.5 md:flex">
            <ThemeSwitcher />
            <LanguageSwitcher className="max-w-28" />
          </div>
          {societyId ? <NotificationBell societyId={societyId} /> : null}
          <AccountMenu
            label={label}
            email={email}
            signOutReturnTo={signOutReturnTo}
            isPlatformOwner={isPlatformOwner}
          />
        </div>
      </div>
    </header>
  );
}
