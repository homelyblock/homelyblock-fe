"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import type { ActionMenuItem } from "@/components/ui/action-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QueryError } from "@/components/layout/status-views";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { primaryActionClassName } from "@/components/ui/control";
import { ResourceCrudActions } from "@/components/ui/resource-crud-actions";
import { ResourceListPage } from "@/components/ui/resource-list-page";
import { useResourceSelection } from "@/components/ui/use-resource-selection";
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

  const items = query.data?.items ?? [];
  const getRowId = useCallback((row: PlatformTheme) => row.id, []);
  const selection = useResourceSelection(items, getRowId);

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

  const columns = useMemo<DataGridColumn<PlatformTheme>[]>(
    () => [
      {
        id: "name",
        header: "Theme",
        mobile: "primary",
        cell: (theme) => (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-semibold text-foreground">
                {theme.name}
              </p>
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
              <p className="line-clamp-2 text-xs text-muted-foreground md:hidden">
                {theme.description}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "swatches",
        header: "Colors",
        mobile: "detail",
        cell: (theme) => <ThemeSwatches colors={theme.colors} />,
      },
      {
        id: "updated",
        header: "Updated",
        mobile: "detail",
        hideBelowMd: true,
        cell: (theme) => (
          <span className="text-muted-foreground">
            {formatDateTime(theme.updatedAt, intl)}
          </span>
        ),
      },
    ],
    [intl],
  );

  function rowActions(theme: PlatformTheme): ActionMenuItem[] {
    return [
      {
        key: "preview",
        label: "Preview",
        variant: "outline",
        onClick: () => setPreviewTarget(theme),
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
  }

  const canDeleteSelected = Boolean(
    selection.selected && !selection.selected.isActive,
  );

  return (
    <div className="space-y-4">
      {banner ? <Alert tone="success">{banner}</Alert> : null}
      {actionError ? <Alert>{actionError}</Alert> : null}

      <ResourceListPage
        embedded
        toolbarActions={() => (
          <ResourceCrudActions
            addHref="/themes/new"
            addLabel="Create theme"
            canEdit={selection.hasSelection}
            canDelete={canDeleteSelected}
            pending={pending}
            onEdit={() => {
              if (!selection.selected) return;
              router.push(`/themes/${selection.selected.id}/edit`);
            }}
            onDelete={() => {
              if (!selection.selected || selection.selected.isActive) return;
              setActionError(null);
              setDeleteTarget(selection.selected);
            }}
          />
        )}
      >
        <DataGrid
          rows={items}
          columns={columns}
          getRowId={getRowId}
          selectedId={selection.selectedId}
          onSelect={selection.setSelected}
          rowActions={rowActions}
          loading={query.isLoading}
          loadingLabel="Loading themes"
          refreshing={query.isFetching && !query.isLoading}
          emptyTitle="No themes yet"
          emptyDescription="Create a theme to control HomelyBlock’s global appearance."
          emptyAction={
            <Link href="/themes/new" className={primaryActionClassName}>
              Create theme
            </Link>
          }
          error={
            query.isError ? (
              <QueryError
                message={
                  query.error instanceof ApiError
                    ? query.error.message
                    : "Unable to load themes."
                }
                onRetry={() => void query.refetch()}
                retryLabel="Retry"
              />
            ) : undefined
          }
        />
      </ResourceListPage>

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
            selection.clearSelection();
          });
        }}
      />
    </div>
  );
}