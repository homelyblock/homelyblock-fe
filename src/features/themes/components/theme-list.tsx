"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, LoadingSkeleton } from "@/components/layout/status-views";
import { ApiError } from "@/services/api-client";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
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
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {data.items.map((theme) => (
          <li key={theme.id} className="space-y-3 px-4 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    {theme.name}
                  </h2>
                  {theme.isActive ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                      Active
                    </span>
                  ) : null}
                  {theme.isSystem ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      Built-in
                    </span>
                  ) : null}
                </div>
                {theme.description ? (
                  <p className="text-sm text-muted-foreground">{theme.description}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Updated {formatDateTime(theme.updatedAt)}
                </p>
              </div>
              <ThemeSwatches colors={theme.colors} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPreviewTarget(theme)}
              >
                Preview
              </Button>
              <Link href={`/themes/${theme.id}/edit`}>
                <Button type="button" size="sm" variant="outline">
                  Edit
                </Button>
              </Link>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  void runAction(async () => {
                    const token = await getBrowserAccessToken();
                    if (!token) throw new ApiError("Sign in required", 401);
                    const copy = await duplicateTheme(token, theme.id);
                    setBanner(`Duplicated as “${copy.name}”.`);
                  });
                }}
              >
                Duplicate
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={pending || theme.isActive}
                onClick={() => {
                  setActionError(null);
                  setApplyTarget(theme);
                }}
              >
                {theme.isActive ? "Applied" : "Apply"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={pending || theme.isActive}
                onClick={() => {
                  setActionError(null);
                  setDeleteTarget(theme);
                }}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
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
