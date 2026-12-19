"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useViewportHidden } from "@/components/layout/use-viewport-hidden";
import {
  Building2,
  CalendarClock,
  Crown,
  DoorOpen,
  House,
  IdCard,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  PanelLeft,
  Receipt,
  Settings,
  Shield,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import type { AttentionCounts } from "@/features/dashboard/types";

import { countForNav } from "@/features/shell/attention";
import { societyNavAttentionHref } from "@/features/shell/attention-links";
import {
  NAV_GROUPS,
  visibleSocietyNav,
  societyNavKey,
  type NavGroup,
  type SocietyNavKey,
} from "@/features/shell/nav-items";
import { publishSocietyContext } from "@/features/shell/society-context-events";
import { SOCIETY_NAV_OPEN_EVENT } from "@/features/shell/society-nav-events";
import { useAttentionCounts } from "@/features/shell/use-attention-counts";
import { fetchSocieties } from "@/features/societies/api";
import type { MembershipRole } from "@/features/societies/types";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";

type SocietyViewerRole = MembershipRole | "PLATFORM_OWNER";

const ROLE_ICONS: Record<SocietyViewerRole, typeof Shield> = {
  SOCIETY_ADMIN: Shield,
  RESIDENT_USER: House,
  SECURITY_GUARD: ShieldCheck,
  PLATFORM_OWNER: Crown,
};

const SIDEBAR_EVENT = "hb-sidebar-collapsed-change";

function subscribeSidebar(onChange: () => void) {
  window.addEventListener(SIDEBAR_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function sidebarCollapsed() {
  return window.localStorage.getItem("hb-sidebar-collapsed") === "1";
}

const ICONS: Record<SocietyNavKey, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  settings: Settings,
  buildings: Building2,
  units: DoorOpen,
  members: Users,
  household: House,
  residents: UserRound,
  notices: Megaphone,
  visitors: IdCard,
  regularVisitors: CalendarClock,
  billing: Receipt,
  complaints: MessageSquareWarning,
  services: Wrench,
};

const GROUP_LABEL: Record<Exclude<NavGroup, "overview">, string> = {
  community: "nav.groupCommunity",
  communication: "nav.groupCommunication",
  operations: "nav.groupOperations",
  finance: "nav.groupFinance",
};

type SocietySidebarProps = {
  societyId: string;
  societyName: string;
  membershipRole?: SocietyViewerRole | null;
  canManage: boolean;
  includeHousehold?: boolean;
  canAccessCommunityModules?: boolean;
  canGate?: boolean;
};

export function SocietySidebar({
  societyId,
  societyName,
  membershipRole = null,
  canManage,
  includeHousehold = true,
  canAccessCommunityModules = true,
  canGate = false,
}: SocietySidebarProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const active = societyNavKey(pathname, societyId);
  const items = visibleSocietyNav(canManage, {
    includeHousehold,
    canAccessCommunityModules,
    canGate,
  });
  const counts = useAttentionCounts(societyId);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const collapsed = useSyncExternalStore(subscribeSidebar, sidebarCollapsed, () => false);
  const desktopNavRef = useRef<HTMLElement>(null);
  useViewportHidden(desktopNavRef, "mobile");

  useEffect(() => {
    publishSocietyContext({ id: societyId, name: societyName });
    return () => publishSocietyContext(null);
  }, [societyId, societyName]);

  useEffect(() => {
    function onOpenRequest() {
      setOpenPath(pathname);
    }
    window.addEventListener(SOCIETY_NAV_OPEN_EVENT, onOpenRequest);
    return () => window.removeEventListener(SOCIETY_NAV_OPEN_EVENT, onOpenRequest);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenPath(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function toggleCollapsed() {
    window.localStorage.setItem("hb-sidebar-collapsed", collapsed ? "0" : "1");
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }

  const nav = (
    <NavLinks
      items={items}
      societyId={societyId}
      active={active}
      counts={counts}
      canManage={canManage}
      canGate={canGate}
      collapsed={collapsed}
      onNavigate={() => setOpenPath(null)}
    />
  );

  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--theme-overlay)]"
            aria-label={t("shell.closeNav")}
            onClick={() => setOpenPath(null)}
          />
          <div
            id="society-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t("shell.more")}
            className="motion-drawer absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col border-r border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-sidebar-foreground shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 py-3">
              <p className="text-sm font-semibold">{t("shell.more")}</p>
              <button
                type="button"
                className="inline-flex h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-sidebar-accent"
                onClick={() => setOpenPath(null)}
              >
                {t("common.close")}
              </button>
            </div>
            <div className="border-b border-sidebar-border bg-sidebar px-3 py-3">
              <SocietySwitcher
                societyId={societyId}
                societyName={societyName}
                membershipRole={membershipRole}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-sidebar">{nav}</div>
          </div>
        </div>
      ) : null}
      <aside
        ref={desktopNavRef}
        className={`sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex ${
          collapsed ? "md:w-[4.5rem]" : "md:w-60"
        }`}
      >
        <div
          className={`flex border-b border-sidebar-border ${
            collapsed
              ? "flex-col items-center justify-center gap-1 px-1.5 py-2"
              : "items-center gap-1 px-2 py-2.5"
          }`}
        >
          {collapsed ? (
            membershipRole ? (
              <RoleBadge role={membershipRole} compact />
            ) : null
          ) : (
            <div className="min-w-0 flex-1">
              <SocietySwitcher
                societyId={societyId}
                societyName={societyName}
                membershipRole={membershipRole}
              />
            </div>
          )}
          <button
            type="button"
            title={collapsed ? t("shell.expand") : t("shell.collapse")}
            aria-label={collapsed ? t("shell.expand") : t("shell.collapse")}
            aria-pressed={collapsed}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={toggleCollapsed}
          >
            <PanelLeft aria-hidden className="size-4" strokeWidth={2.25} />
          </button>
        </div>
        <nav aria-label={t("common.sections")} className="min-h-0 flex-1 overflow-y-auto">
          {nav}
        </nav>
      </aside>
    </>
  );
}

function SocietyMark() {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-forest text-forest-foreground"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1Z" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function isSocietyViewerRole(value: string | null): value is SocietyViewerRole {
  return value != null && value in ROLE_ICONS;
}

function RoleBadge({
  role,
  compact = false,
}: {
  role: SocietyViewerRole;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const Icon = ROLE_ICONS[role];
  const label = t(`status.${role}`);
  const signedIn = t("shell.signedInAs", { role: label });

  return (
    <span
      title={signedIn}
      aria-label={signedIn}
      className={
        compact
          ? "inline-flex size-8 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--theme-info)_14%,var(--theme-surface))] text-foreground"
          : "mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--theme-info)_14%,var(--theme-surface))] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-foreground"
      }
    >
      <Icon aria-hidden className="size-3 shrink-0" strokeWidth={2.25} />
      {compact ? (
        <span className="sr-only">{label}</span>
      ) : (
        <span className="truncate">{label}</span>
      )}
    </span>
  );
}

function SocietySwitcher({
  societyId,
  societyName,
  membershipRole,
}: {
  societyId: string;
  societyName: string;
  membershipRole: SocietyViewerRole | null;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const query = useQuery({
    queryKey: ["societies", "switcher"],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchSocieties(token, 1, 50);
    },
  });

  const items = query.data?.items ?? [];
  const known = items.some((item) => item.id === societyId);
  const roleBadge = isSocietyViewerRole(membershipRole) ? (
    <RoleBadge role={membershipRole} />
  ) : null;

  if (query.isLoading) {
    return (
      <div className="min-w-0 px-1">
        <p className="text-sm text-muted-foreground" role="status">
          {t("common.loading")}
        </p>
        {roleBadge}
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="flex min-w-0 items-start gap-2 px-1">
        <SocietyMark />
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-semibold">{societyName}</p>
          {roleBadge}
          <Link
            href="/societies"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline md:min-h-0"
          >
            {t("shell.allSocieties")}
          </Link>
        </div>
      </div>
    );
  }

  if (items.length < 2) {
    return (
      <div className="flex min-w-0 items-start gap-2 px-1">
        <SocietyMark />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{societyName}</p>
          {roleBadge}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-start gap-2 px-1">
      <SocietyMark />
      <label className="block min-w-0 flex-1">
        <span className="sr-only">{t("shell.switchSociety")}</span>
        <select
          className="h-11 w-full truncate rounded-xl border border-sidebar-border bg-[var(--theme-input-background)] px-2.5 text-sm font-medium text-foreground shadow-sm"
          value={societyId}
          aria-label={t("shell.switchSociety")}
          onChange={(event) => {
            router.push(`/societies/${event.target.value}`);
          }}
        >
          {known ? null : <option value={societyId}>{societyName}</option>}
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        {roleBadge}
        {query.data && query.data.total > items.length ? (
          <Link
            href="/societies"
            className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline md:min-h-0"
          >
            {t("shell.allSocieties")}
          </Link>
        ) : null}
      </label>
    </div>
  );
}

function NavLinks({
  items,
  societyId,
  active,
  counts,
  canManage,
  canGate,
  collapsed,
  onNavigate,
}: {
  items: ReturnType<typeof visibleSocietyNav>;
  societyId: string;
  active: SocietyNavKey;
  counts: AttentionCounts | undefined;
  canManage: boolean;
  canGate: boolean;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-4 px-2 py-3">
      {NAV_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group);
        if (groupItems.length === 0) return null;
        const labelKey = group === "overview" ? null : GROUP_LABEL[group];
        return (
          <div key={group}>
            {labelKey && !collapsed ? (
              <p className="mb-1 flex items-center gap-2 px-3 text-xs font-medium text-muted-foreground">
                <span aria-hidden className="h-3 w-0.5 rounded-full bg-[var(--sidebar-heading)]" />
                {t(labelKey)}
              </p>
            ) : null}
            <ul className="flex flex-col gap-0.5">
              {groupItems.map((item) => {
                const Icon = ICONS[item.key];
                const isActive = item.key === active;
                const count = countForNav(item.key, counts);
                const translated = t(`nav.${item.key}`);
                const label = translated === `nav.${item.key}` ? item.label : translated;
                const href = societyNavAttentionHref(societyId, item.key, {
                  canManage,
                  canGate,
                  attentionCount: count,
                  baseHref: item.href(societyId),
                });
                return (
                  <li key={item.key}>
                    <Link
                      href={href}
                      title={collapsed ? label : undefined}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={count > 0 ? `${label}, ${t("nav.pending", { count })}` : label}
                      onClick={onNavigate}
                      data-active={isActive ? "true" : "false"}
                      className={
                        isActive
                          ? "nav-item relative text-sm shadow-[inset_2px_0_0_var(--theme-nav-indicator)] md:min-h-10"
                          : "nav-item relative text-sm font-medium hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:min-h-10"
                      }
                    >
                      <Icon aria-hidden className="size-4 shrink-0" />
                      {collapsed ? (
                        count > 0 ? (
                          <span className="sr-only">{count}</span>
                        ) : null
                      ) : (
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                      )}
                      {!collapsed && count > 0 ? (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                          {count > 99 ? "99+" : count}
                        </span>
                      ) : null}
                      {collapsed && count > 0 ? (
                        <span className="absolute ml-6 size-1.5 rounded-full bg-primary" aria-hidden />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
