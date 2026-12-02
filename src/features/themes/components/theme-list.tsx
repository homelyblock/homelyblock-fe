"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, LoadingSkeleton } from "@/components/layout/status-views";
import { ApiError } from "@/services/api-client";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { publishActiveTheme } from "../apply-theme";
import {
  applyTheme,
  deleteTheme,
  duplicateTheme,
  fetchThemes,
} from "../api";
import { invalidatePlatformThemeCache } from "../invalidate-platform-theme";
import type { PlatformTheme } from "../types";
import { ThemePreviewDialog } from "./theme-preview-dialog";
import { ThemeSwatches } from "./theme-swatches";

export function ThemeList() {
  const { intl } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [applyTarget, setApplyTarget] = useState<PlatformTheme | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlatformTheme | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PlatformTheme | null>(null);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["platform-themes"],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchThemes(token);
    },
  });

  async function runAction(action: () => Promise<void>) {
    setActionError(null);
    setPending(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["platform-themes"] });
      router.refresh();
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : "Action failed.",
      );
    } finally {
      setPending(false);
    }
  }

  if (query.isLoading) {
    return <LoadingSkeleton label="Loading themes" />;
  }

  if (query.isError) {
    const message =
      query.error instanceof ApiError
        ? query.error.message
        : "Unable to load themes.";
    return <Alert>{message}</Alert>;
  }

  const data = query.data;
  if (!data || data.items.length === 0) {
    return (
      <EmptyState
        title="No themes yet"
        description="Create a theme to control HomelyBlock’s global appearance."
      />
    );
  }

  return (
    <div className="space-y-4">
      {banner ? <Alert tone="success">{banner}</Alert> : null}
      {actionError ? <Alert>{actionError}</Alert> : null}
      <ul className="module-list">
        {data.items.map((theme) => {
          const actions: ActionMenuItem[] = [
            {
              key: "preview",
              label: "Preview",
              variant: "outline",
              onClick: () => setPreviewTarget(theme),
            },
            {
              key: "edit",
              label: "Edit",
              variant: "outline",
              href: `/themes/${theme.id}/edit`,
            },
            {
              key: "duplicate",
              label: "Duplicate",
              variant: "outline",
              disabled: pending,
              onClick: () => {
                void runAction(async () => {
                  const token = await getBrowserAccessToken();
                  if (!token) throw new ApiError("Sign in required", 401);
                  const copy = await duplicateTheme(token, theme.id);
                  setBanner(`Duplicated as “${copy.name}”.`);
                });
              },
            },
            {
              key: "apply",
              label: theme.isActive ? "Applied" : "Apply",
              primary: !theme.isActive,
              disabled: pending || theme.isActive,
              onClick: () => {
                setActionError(null);
                setApplyTarget(theme);
              },
            },
            {
              key: "delete",
              label: "Delete",
              variant: "destructive",
              disabled: pending || theme.isActive,
              onClick: () => {
                setActionError(null);
                setDeleteTarget(theme);
              },
            },
          ];
          return (
            <li key={theme.id} className="list-row px-3 py-2.5 sm:px-3.5">
              <div className="flex items-start gap-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                      {theme.name}
                    </h2>
                    {theme.isActive ? (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        Active
                      </span>
                    ) : null}
                    {theme.isSystem ? (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        Built-in
                      </span>
                    ) : null}
                  </div>
                  {theme.description ? (
                    <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
                      {theme.description}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <ThemeSwatches colors={theme.colors} />
                    <p className="text-xs text-muted-foreground">
                      Updated {formatDateTime(theme.updatedAt, intl)}
                    </p>
                  </div>
                </div>
                <ActionMenu actions={actions} />
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(applyTarget)}
        title="Apply theme globally?"
        description={
          applyTarget
            ? `“${applyTarget.name}” will become the appearance for every HomelyBlock user — residents, society admins, and platform owners.`
            : undefined
        }
        confirmLabel="Apply theme"
        tone="default"
        pending={pending}
        error={actionError ?? undefined}
        onCancel={() => {
          if (!pending) setApplyTarget(null);
        }}
        onConfirm={() => {
          if (!applyTarget) return;
          void runAction(async () => {
            const token = await getBrowserAccessToken();
            if (!token) throw new ApiError("Sign in required", 401);
            const applied = await applyTheme(token, applyTarget.id);
            publishActiveTheme({
              id: applied.id,
              name: applied.name,
              colors: applied.colors,
              updatedAt: applied.updatedAt,
            });
            await invalidatePlatformThemeCache();
            setBanner(`“${applied.name}” is now the active platform theme.`);
            setApplyTarget(null);
          });
        }}
      />

      <ThemePreviewDialog
        theme={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete theme?"
        description={
          deleteTarget
            ? `Delete “${deleteTarget.name}”? This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        pending={pending}
        error={actionError ?? undefined}
        onCancel={() => {
          if (!pending) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (!deleteTarget) return;
          void runAction(async () => {
            const token = await getBrowserAccessToken();
            if (!token) throw new ApiError("Sign in required", 401);
            await deleteTheme(token, deleteTarget.id);
            setBanner(`Deleted “${deleteTarget.name}”.`);
            setDeleteTarget(null);
          });
        }}
      />
    </div>
  );
}
