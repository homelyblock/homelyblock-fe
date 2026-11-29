"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { PlatformTheme } from "../types";
import { ThemePreview } from "./theme-preview";

type ThemePreviewDialogProps = {
  theme: PlatformTheme | null;
  onClose: () => void;
};

/** Read-only preview of a saved theme without opening the editor. */
export function ThemePreviewDialog({ theme, onClose }: ThemePreviewDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const open = Boolean(theme);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="w-full max-w-3xl rounded-2xl border border-border bg-card text-foreground shadow-2xl"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onClose={onClose}
    >
      {theme ? (
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id={titleId} className="text-base font-semibold">
                Preview · {theme.name}
              </h2>
              {theme.description ? (
                <p className="mt-1 text-sm text-muted-foreground">{theme.description}</p>
              ) : null}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
          <ThemePreview colors={theme.colors} />
        </div>
      ) : null}
    </dialog>
  );
}
