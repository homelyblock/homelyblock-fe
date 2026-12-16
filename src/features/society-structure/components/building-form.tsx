"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { ApiError } from "@/services/api-client";
import { createBuilding, updateBuilding } from "../api";
import { createBuildingSchema } from "../schemas";
import type { Building } from "../types";

type BuildingFormProps = {
  societyId: string;
  building?: Building;
};

export function BuildingForm({ societyId, building }: BuildingFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function onSubmit(formData: FormData) {
    const parsed = createBuildingSchema.safeParse({
      name: formData.get("name"),
      code: formData.get("code"),
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const next: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(flattened)) {
        if (value && value.length > 0) next[key] = value;
      }
      setFieldErrors(next);
      setStatus("error");
      setMessage(t("common.checkFields"));
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }

        if (building) {
          await updateBuilding(token, societyId, building.id, parsed.data);
          await queryClient.invalidateQueries({
            queryKey: ["buildings", societyId],
          });
          router.push(
            `/societies/${societyId}/buildings/${building.id}`,
          );
          router.refresh();
          return;
        }

        const created = await createBuilding(token, societyId, parsed.data);
        await queryClient.invalidateQueries({
          queryKey: ["buildings", societyId],
        });
        router.push(`/societies/${societyId}/buildings/${created.id}`);
        router.refresh();
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("buildings.failed"),
        );
      }
    });
  }

  return (
    <form
      noValidate
      onSubmit={preservedSubmit(onSubmit)}
      className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
    >
      <div>
        <h1 className="text-base font-semibold text-foreground">
          {building ? t("forms.editBuilding") : t("forms.addBuilding")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("forms.codeUnique")}
        </p>
      </div>
      <Field
        id="building-name"
        name="name"
        label={t("forms.name")}
        defaultValue={building?.name ?? ""}
        key={`name-${building?.id ?? "new"}`}
        error={fieldErrors.name}
      />
      <Field
        id="building-code"
        name="code"
        label={t("forms.code")}
        defaultValue={building?.code ?? ""}
        key={`code-${building?.id ?? "new"}`}
        error={fieldErrors.code}
      />
      <AuthStatus status={status} message={message} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? t("common.saving")
            : building
              ? t("forms.updateBuilding")
              : t("forms.createBuilding")}
        </Button>
      </div>
    </form>
  );
}