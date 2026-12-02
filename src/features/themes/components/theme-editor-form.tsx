"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/services/api-client";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { createTheme, updateTheme } from "../api";
import { publishActiveTheme } from "../apply-theme";
import { invalidatePlatformThemeCache } from "../invalidate-platform-theme";
import {
  EVERGREEN_IVORY_COLORS,
  evaluateContrast,
  THEME_COLOR_GROUPS,
  THEME_COLOR_LABELS,
  type ThemeColors,
} from "../theme-colors";
import { themeFormSchema, type ThemeFormValues } from "../schemas";
import { ColorField } from "./color-field";
import { ThemePreview } from "./theme-preview";

type ThemeEditorFormProps = {
  mode: "create" | "edit";
  themeId?: string;
  initialName?: string;
  initialDescription?: string | null;
  initialColors?: ThemeColors;
  /** When true, saving also refreshes the live platform theme in this browser. */
  isActive?: boolean;
};

export function ThemeEditorForm({
  mode,
  themeId,
  initialName = "",
  initialDescription = "",
  initialColors = EVERGREEN_IVORY_COLORS,
  isActive = false,
}: ThemeEditorFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const form = useForm<ThemeFormValues>({
    resolver: zodResolver(themeFormSchema),
    defaultValues: {
      name: initialName,
      description: initialDescription ?? "",
      colors: initialColors,
    },
    mode: "onChange",
  });

  const colors =
    useWatch({ control: form.control, name: "colors" }) ?? initialColors;
  const contrastWarnings = useMemo(() => evaluateContrast(colors), [colors]);
  const critical = contrastWarnings.filter((w) => w.severity === "critical");

  async function onSubmit(values: ThemeFormValues) {
    setSubmitError(null);
    const draftCritical = evaluateContrast(values.colors).filter(
      (warning) => warning.severity === "critical",
    );
    if (draftCritical.length > 0) {
      setSubmitError(
        `Critical contrast issues must be fixed before saving: ${draftCritical
          .map((warning) => warning.pair)
          .join("; ")}.`,
      );
      return;
    }
    setPending(true);
    try {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
        colors: values.colors,
      };
      if (mode === "create") {
        const created = await createTheme(token, payload);
        router.push(`/themes?created=${encodeURIComponent(created.name)}`);
        router.refresh();
        return;
      }
      if (!themeId) {
        throw new Error("Missing theme id");
      }
      const updated = await updateTheme(token, themeId, {
        name: payload.name,
        description: payload.description ?? null,
        colors: payload.colors,
      });
      if (isActive || updated.isActive) {
        publishActiveTheme({
          id: updated.id,
          name: updated.name,
          colors: updated.colors,
          updatedAt: updated.updatedAt,
        });
        await invalidatePlatformThemeCache();
      }
      router.push(`/themes?updated=${encodeURIComponent(payload.name)}`);
      router.refresh();
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : "Unable to save theme.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]"
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="space-y-6">
        <div className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5">
          <div className="space-y-1.5">
            <label htmlFor="theme-name" className="text-sm font-medium">
              Theme name
            </label>
            <input
              id="theme-name"
              className="h-11 w-full rounded-lg border border-input bg-[var(--theme-input-background)] px-3 text-sm"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p role="alert" className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="theme-description" className="text-sm font-medium">
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="theme-description"
              rows={2}
              className="w-full rounded-lg border border-input bg-[var(--theme-input-background)] px-3 py-2 text-sm"
              {...form.register("description")}
            />
          </div>
        </div>

        {THEME_COLOR_GROUPS.map((group) => (
          <section
            key={group.id}
            className="surface-card space-y-3 px-4 py-4 sm:px-5 sm:py-5"
          >
            <h2 className="text-sm font-semibold text-foreground">{group.label}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {group.keys.map((key) => (
                <ColorField
                  key={key}
                  label={THEME_COLOR_LABELS[key]}
                  value={colors[key]}
                  defaultValue={EVERGREEN_IVORY_COLORS[key]}
                  onChange={(value) =>
                    form.setValue(`colors.${key}`, value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  error={form.formState.errors.colors?.[key]?.message}
                />
              ))}
            </div>
          </section>
        ))}

        {contrastWarnings.length > 0 ? (
          <Alert tone={critical.length > 0 ? "error" : "warning"}>
            <p className="font-medium">
              {critical.length > 0
                ? "Critical contrast issues"
                : "Contrast warnings"}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-sm">
              {contrastWarnings.map((warning) => (
                <li key={warning.pair}>
                  {warning.pair}: {warning.ratio}:1 (need {warning.minimum}:1).
                  Consider darkening text or lightening the background.
                </li>
              ))}
            </ul>
          </Alert>
        ) : null}

        {submitError ? <Alert>{submitError}</Alert> : null}

        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={pending || critical.length > 0}
            aria-busy={pending}
          >
            {pending ? "Saving…" : mode === "create" ? "Save theme" : "Save changes"}
          </Button>
          <Link href="/themes" className="inline-flex">
            <Button type="button" variant="outline" disabled={pending}>
              Cancel
            </Button>
          </Link>
        </div>
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <ThemePreview colors={colors} />
      </div>
    </form>
  );
}
