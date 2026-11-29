"use client";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import {
  colorsToCssDeclarations,
  type ThemeColors,
} from "../theme-colors";

/**
 * Isolated preview: applies draft colors only inside this subtree via a scoped
 * style element, so unsaved edits never change the live platform theme.
 */
export function ThemePreview({ colors }: { colors: ThemeColors }) {
  const css = `[data-theme-preview]{${colorsToCssDeclarations(colors)}--background:var(--theme-bg);--foreground:var(--theme-text);--card:var(--theme-surface);--card-foreground:var(--theme-text);--primary:var(--theme-primary);--primary-foreground:var(--theme-primary-foreground);--secondary:var(--theme-surface-muted);--secondary-foreground:var(--theme-text);--muted:var(--theme-surface-muted);--muted-foreground:var(--theme-text-secondary);--accent:var(--theme-sage);--accent-foreground:var(--theme-primary);--destructive:var(--theme-danger);--border:var(--theme-border);--input:var(--theme-input-border);--ring:var(--theme-focus-ring);--sidebar:var(--theme-sidebar);--sidebar-foreground:var(--theme-sidebar-foreground);--sidebar-accent:var(--theme-sidebar-accent);--sidebar-accent-foreground:var(--theme-sidebar-accent-foreground);}`;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Live preview</h3>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        data-theme-preview
        className="overflow-hidden rounded-2xl border border-border shadow-[var(--theme-shadow)]"
        style={{ background: "var(--theme-bg)", color: "var(--theme-text)" }}
      >
        <div
          className="flex border-b"
          style={{
            background: "var(--theme-top-nav)",
            color: "var(--theme-top-nav-text)",
            borderColor: "var(--theme-border)",
          }}
        >
          <div
            className="hidden w-40 shrink-0 border-r p-3 sm:block"
            style={{
              background: "var(--theme-sidebar)",
              color: "var(--theme-sidebar-foreground)",
              borderColor: "var(--theme-border)",
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">
              Menu
            </p>
            <div
              className="mt-2 rounded-lg px-2 py-1.5 text-sm font-semibold"
              style={{
                background: "var(--theme-sidebar-accent)",
                color: "var(--theme-sidebar-accent-foreground)",
              }}
            >
              Overview
            </div>
            <div className="mt-1 rounded-lg px-2 py-1.5 text-sm">Notices</div>
          </div>
          <div className="min-w-0 flex-1 p-4">
            <p className="text-xs font-medium" style={{ color: "var(--theme-top-nav-text)" }}>
              HomelyBlock
            </p>
            <h4 className="mt-2 text-lg font-semibold" style={{ color: "var(--theme-text)" }}>
              Society overview
            </h4>
            <p className="mt-1 text-sm" style={{ color: "var(--theme-text-secondary)" }}>
              Sample body text for readability checks.
            </p>
            <div
              className="mt-4 rounded-xl border p-3"
              style={{
                background: "var(--theme-surface)",
                borderColor: "var(--theme-border)",
              }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm">
                  Primary
                </Button>
                <Button type="button" size="sm" variant="outline">
                  Secondary
                </Button>
                <StatusBadge value="OPEN" />
                <StatusBadge value="RESOLVED" />
              </div>
              <label className="mt-3 block text-sm" style={{ color: "var(--theme-text)" }}>
                Sample input
                <input
                  type="text"
                  defaultValue="A-101"
                  className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
                  style={{
                    background: "var(--theme-input-background)",
                    borderColor: "var(--theme-input-border)",
                    color: "var(--theme-text)",
                  }}
                />
              </label>
              <div className="mt-3 overflow-hidden rounded-lg border" style={{ borderColor: "var(--theme-border)" }}>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 font-medium">Unit</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderTop: "1px solid var(--theme-border)" }}>
                      <td className="px-3 py-2">A-101</td>
                      <td className="px-3 py-2" style={{ color: "var(--theme-text-secondary)" }}>
                        Active
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div
                className="mt-3 rounded-xl border p-3"
                style={{
                  background: "var(--theme-surface)",
                  borderColor: "var(--theme-border)",
                  boxShadow: "var(--theme-shadow-raised)",
                }}
              >
                <p className="text-sm font-semibold">Dialog sample</p>
                <p className="mt-1 text-xs" style={{ color: "var(--theme-text-secondary)" }}>
                  Confirm before applying a theme globally.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
