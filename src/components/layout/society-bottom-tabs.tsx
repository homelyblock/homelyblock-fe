"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DoorOpen,
  Ellipsis,
  IdCard,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  Users,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useViewportHidden } from "@/components/layout/use-viewport-hidden";
import { SOCIETY_TABS_CLASS } from "@/components/layout/bottom-chrome";
import { countForNav } from "@/features/shell/attention";
import { societyNavAttentionHref } from "@/features/shell/attention-links";
import {
  isMobilePrimaryTab,
  mobileMoreNav,
  mobilePrimaryTabs,
  type MobilePrimaryTabKey,
} from "@/features/shell/mobile-primary-nav";
import {
  SOCIETY_NAV_ITEMS,
  societyNavKey,
  type SocietyNavKey,
} from "@/features/shell/nav-items";
import { requestSocietyNavOpen } from "@/features/shell/society-nav-events";
import { useAttentionCounts } from "@/features/shell/use-attention-counts";
import { useI18n } from "@/i18n/provider";

const TAB_ICONS: Record<MobilePrimaryTabKey, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  notices: Megaphone,
  billing: Receipt,
  complaints: MessageSquareWarning,
  members: Users,
  units: DoorOpen,
  visitors: IdCard,
};

type SocietyBottomTabsProps = {
  societyId: string;
  canManage: boolean;
  includeHousehold?: boolean;
  canAccessCommunityModules?: boolean;
  canGate?: boolean;
};

function tabLabel(
  key: SocietyNavKey,
  fallback: string,
  t: (key: string, vars?: Record<string, string | number>) => string,
) {
  const short = t(`navTab.${key}`);
  if (short !== `navTab.${key}`) return short;
  const full = t(`nav.${key}`);
  return full === `nav.${key}` ? fallback : full;
}

function fullNavLabel(
  key: SocietyNavKey,
  fallback: string,
  t: (key: string, vars?: Record<string, string | number>) => string,
) {
  const full = t(`nav.${key}`);
  return full === `nav.${key}` ? fallback : full;
}

export function SocietyBottomTabs({
  societyId,
  canManage,
  includeHousehold = true,
  canAccessCommunityModules = true,
  canGate = false,
}: SocietyBottomTabsProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const tabsRef = useRef<HTMLElement>(null);
  useViewportHidden(tabsRef, "desktop");
  const active = societyNavKey(pathname, societyId);
  const navOptions = { includeHousehold, canAccessCommunityModules, canGate };
  const tabs = mobilePrimaryTabs(canManage, navOptions);
  const moreItems = mobileMoreNav(canManage, navOptions);
  const counts = useAttentionCounts(societyId);
  const moreActive = !isMobilePrimaryTab(active, canManage, navOptions);
  const moreCount = moreItems.reduce(
    (sum, item) => sum + countForNav(item.key, counts),
    0,
  );

  useEffect(() => {
    document.documentElement.classList.add(SOCIETY_TABS_CLASS);
    return () => {
      document.documentElement.classList.remove(SOCIETY_TABS_CLASS);
    };
  }, []);

  return (
    <nav
      ref={tabsRef}
      aria-label={t("shell.appTabs")}
      className="app-chrome fixed inset-x-0 bottom-0 z-40 border-t border-border pb-[env(safe-area-inset-bottom)] text-[var(--theme-top-nav-text)] shadow-[0_-6px_20px_color-mix(in_srgb,var(--theme-text)_6%,transparent)] md:hidden"
    >
      <ul className="grid h-[3.5rem] grid-cols-5">
        {tabs.map((key) => {
          const item = SOCIETY_NAV_ITEMS.find((entry) => entry.key === key);
          if (!item) return null;
          const Icon = TAB_ICONS[key as MobilePrimaryTabKey] ?? LayoutDashboard;
          const selected = active === key;
          const count = countForNav(key, counts);
          const href = societyNavAttentionHref(societyId, key, {
            canManage,
            canGate,
            attentionCount: count,
            baseHref: item.href(societyId),
          });
          const label = tabLabel(key, item.label, t);
          const accessible = fullNavLabel(key, item.label, t);
          return (
            <li key={key} className="min-w-0">
              <Link
                href={href}
                aria-current={selected ? "page" : undefined}
                aria-label={
                  count > 0
                    ? `${accessible} · ${t("nav.pending", { count })}`
                    : accessible
                }
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 px-0.5 text-xs font-medium leading-tight ${
                  selected
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span
                  className={`relative flex size-8 items-center justify-center rounded-full ${
                    selected
                      ? "bg-[color-mix(in_srgb,var(--theme-primary)_16%,transparent)]"
                      : ""
                  }`}
                >
                  <Icon
                    aria-hidden
                    className="size-5"
                    strokeWidth={selected ? 2.25 : 1.75}
                  />
                  {count > 0 ? (
                    <span className="attention-chip absolute -top-1.5 -right-2.5 min-h-5 min-w-5 px-1 text-[11px] leading-none">
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate px-0.5">{label}</span>
              </Link>
            </li>
          );
        })}
        <li className="min-w-0">
          <button
            type="button"
            aria-controls="society-nav-drawer"
            aria-haspopup="dialog"
            aria-current={moreActive ? "page" : undefined}
            aria-label={
              moreCount > 0
                ? `${t("shell.more")} · ${t("nav.pending", { count: moreCount })}`
                : t("shell.more")
            }
            className={`relative flex h-full w-full flex-col items-center justify-center gap-0.5 px-0.5 text-xs font-medium leading-tight ${
              moreActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => requestSocietyNavOpen()}
          >
            <span
              className={`relative flex size-8 items-center justify-center rounded-full ${
                moreActive
                  ? "bg-[color-mix(in_srgb,var(--theme-primary)_16%,transparent)]"
                  : ""
              }`}
            >
              <Ellipsis
                aria-hidden
                className="size-5"
                strokeWidth={moreActive ? 2.25 : 1.75}
              />
              {moreCount > 0 ? (
                <span className="attention-chip absolute -top-1.5 -right-2.5 min-h-5 min-w-5 px-1 text-[11px] leading-none">
                  {moreCount > 99 ? "99+" : moreCount}
                </span>
              ) : null}
            </span>
            <span className="max-w-full truncate px-0.5">{t("shell.more")}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

