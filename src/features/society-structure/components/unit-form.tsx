"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { controlClassName } from "@/components/ui/control";
import { OptionSearch } from "@/components/ui/option-search";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { ApiError } from "@/services/api-client";
import { createUnit, fetchBuildings, updateUnit } from "../api";
import { createUnitSchema } from "../schemas";
import type { Unit } from "../types";

type UnitFormProps = {
  societyId: string;
  unit?: Unit;
  defaultBuildingId?: string;
};

export function UnitForm({
  societyId,
  unit,
  defaultBuildingId,
}: UnitFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [buildingSearch, setBuildingSearch] = useState("");

  const buildingsQuery = useQuery({
    queryKey: ["buildings", societyId, "options", buildingSearch],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchBuildings(token, societyId, {
        limit: 100,
        ...(buildingSearch.trim() ? { q: buildingSearch.trim() } : {}),
      });
    },
  });

  const buildings = buildingsQuery.data?.items ?? [];
  const buildingNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const building of buildings) {
      map.set(building.id, `${building.name} (${building.code})`);
    }
    return map;
  }, [buildings]);

  function onSubmit(formData: FormData) {
    const parsed = createUnitSchema.safeParse({
      buildingId: unit?.buildingId ?? formData.get("buildingId"),
      unitNumber: formData.get("unitNumber"),
      status: formData.get("status") || "ACTIVE",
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

        if (unit) {
          await updateUnit(token, societyId, unit.id, {
            unitNumber: parsed.data.unitNumber,
            status: parsed.data.status,
          });
          await queryClient.invalidateQueries({
            queryKey: ["units", societyId],
          });
          router.push(`/societies/${societyId}/units/${unit.id}`);
          router.refresh();
          return;
        }

        const created = await createUnit(token, societyId, parsed.data);
        await queryClient.invalidateQueries({
          queryKey: ["units", societyId],
        });
        router.push(`/societies/${societyId}/units/${created.id}`);
        router.refresh();
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError ? error.message : "Unable to save unit.",
        );
      }
    });
  }

  const initialBuildingId =
    unit?.buildingId ?? defaultBuildingId ?? "";

  return (
    <form
      noValidate
      onSubmit={preservedSubmit(onSubmit)}
      className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
    >
      <div>
        <h1 className="text-base font-semibold text-foreground">
          {unit ? t("forms.editUnit") : t("forms.addUnit")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("structure.unitNumberHint")}
        </p>
      </div>

      {!unit ? (
        <div className="space-y-1.5">
          <label
            htmlFor="unit-building"
            className="block text-sm font-medium text-foreground"
          >
            {t("nav.buildings")}
          </label>
          <OptionSearch
            id="unit-building-search"
            label={t("work.findBuilding")}
            value={buildingSearch}
            onChange={setBuildingSearch}
            total={buildingsQuery.data?.total}
            shown={buildings.length}
          />
          <select
            id="unit-building"
            name="buildingId"
            defaultValue={initialBuildingId}
            className={controlClassName}
            aria-invalid={Boolean(fieldErrors.buildingId?.length)}
          >
            <option value="" disabled>
              {t("structure.selectBuilding")}
            </option>
            {buildings.map((building) => (
              <option key={building.id} value={building.id}>
                {building.name} ({building.code})
              </option>
            ))}
          </select>
          {fieldErrors.buildingId?.length ? (
            <p className="text-sm text-destructive">
              {fieldErrors.buildingId[0]}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("nav.buildings")}:{" "}
          {buildingNameById.get(unit.buildingId) ?? "—"}
        </p>
      )}

      <Field
        id="unit-number"
        name="unitNumber"
        label={t("forms.unitNumber")}
        defaultValue={unit?.unitNumber ?? ""}
        key={`unit-${unit?.id ?? "new"}`}
        error={fieldErrors.unitNumber}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="unit-status"
          className="block text-sm font-medium text-foreground"
        >
          {t("directory.status")}
        </label>
        <select
          id="unit-status"
          name="status"
          defaultValue={unit?.status ?? "ACTIVE"}
          key={`status-${unit?.id ?? "new"}`}
          className={controlClassName}
        >
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
      </div>

      <AuthStatus status={status} message={message} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || (!unit && buildings.length === 0)}>
          {pending ? t("common.saving") : unit ? "Update unit" : "Create unit"}
        </Button>
      </div>
    </form>
  );
}