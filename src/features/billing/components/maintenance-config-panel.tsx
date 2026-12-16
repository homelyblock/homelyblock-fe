"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { preservedSubmit } from "@/lib/form-submit";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import {
  createMaintenanceConfig,
  fetchMaintenanceConfigs,
  updateMaintenanceConfig,
} from "../api";
import { formatMoney } from "../format";

type MaintenanceConfigPanelProps = {
  societyId: string;
};

export function MaintenanceConfigPanel({
  societyId,
}: MaintenanceConfigPanelProps) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const configsQuery = useQuery({
    queryKey: ["maintenance-configs", societyId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchMaintenanceConfigs(token, societyId);
    },
  });

  function onCreate(formData: FormData, form: HTMLFormElement) {
    const name = String(formData.get("name") ?? "").trim();
    const monthlyAmount = String(formData.get("monthlyAmount") ?? "").trim();
    const dueDayOfMonth = Number(formData.get("dueDayOfMonth"));
    const description = String(formData.get("description") ?? "").trim();
    const additionalAmount = String(
      formData.get("additionalAmount") ?? "",
    ).trim();
    const additionalDescription = String(
      formData.get("additionalDescription") ?? "",
    ).trim();

    const nextErrors: Record<string, string[]> = {};
    if (!name) nextErrors.name = [t("billing.configNameRequired")];
    if (!/^\d+(\.\d{1,2})?$/.test(monthlyAmount)) {
      nextErrors.monthlyAmount = [t("billing.configAmountInvalid")];
    }
    if (
      !Number.isInteger(dueDayOfMonth) ||
      dueDayOfMonth < 1 ||
      dueDayOfMonth > 28
    ) {
      nextErrors.dueDayOfMonth = [t("billing.configDueDayInvalid")];
    }
    if (additionalAmount && !/^\d+(\.\d{1,2})?$/.test(additionalAmount)) {
      nextErrors.additionalAmount = [t("billing.configAmountInvalid")];
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setStatus("error");
      setMessage(t("billing.configCheckFields"));
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await createMaintenanceConfig(token, societyId, {
          name,
          monthlyAmount,
          dueDayOfMonth,
          description: description || undefined,
          additionalAmount: additionalAmount || undefined,
          additionalDescription: additionalDescription || undefined,
        });
        setStatus("success");
        setMessage(t("billing.configSaved"));
        form.reset();
        await queryClient.invalidateQueries({
          queryKey: ["maintenance-configs", societyId],
        });
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("billing.configSaveFailed"),
        );
      }
    });
  }

  function toggleStatus(configId: string, next: "ACTIVE" | "INACTIVE") {
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await updateMaintenanceConfig(token, configId, { status: next });
        setStatus("success");
        setMessage(
          next === "ACTIVE"
            ? t("billing.configActivated")
            : t("billing.configDeactivated"),
        );
        await queryClient.invalidateQueries({
          queryKey: ["maintenance-configs", societyId],
        });
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("billing.configUpdateFailed"),
        );
      }
    });
  }

  return (
    <div className="module-stack">
      <PageHeader
        title={t("billing.configTitle")}
        description={t("billing.configHelp")}
      />

      <AuthStatus status={status} message={message} />

      <form
        noValidate
        onSubmit={preservedSubmit(onCreate)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
      >
        <Field
          id="name"
          name="name"
          label={t("billing.configName")}
          error={fieldErrors.name}
        />
        <Field
          id="description"
          name="description"
          label={t("billing.configDescription")}
          error={fieldErrors.description}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="monthlyAmount"
            name="monthlyAmount"
            label={t("billing.configMonthlyAmount")}
            inputMode="decimal"
            placeholder="1500.00"
            error={fieldErrors.monthlyAmount}
          />
          <Field
            id="dueDayOfMonth"
            name="dueDayOfMonth"
            label={t("billing.configDueDay")}
            type="number"
            min={1}
            max={28}
            defaultValue={10}
            error={fieldErrors.dueDayOfMonth}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="additionalAmount"
            name="additionalAmount"
            label={t("billing.configAdditionalAmount")}
            inputMode="decimal"
            placeholder="0.00"
            error={fieldErrors.additionalAmount}
          />
          <Field
            id="additionalDescription"
            name="additionalDescription"
            label={t("billing.configAdditionalDescription")}
            error={fieldErrors.additionalDescription}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {t("billing.configCycleHint")}
        </p>
        <Button type="submit" disabled={pending}>
          {pending ? t("common.saving") : t("billing.configSave")}
        </Button>
      </form>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">
          {t("billing.configExisting")}
        </h3>
        {configsQuery.isLoading ? (
          <p className="text-sm text-muted-foreground" role="status">
            {t("common.loading")}
          </p>
        ) : null}
        {configsQuery.isError ? (
          <p role="alert" className="inline-alert">
            {configsQuery.error instanceof ApiError
              ? configsQuery.error.message
              : t("billing.generateConfigsFailed")}
          </p>
        ) : null}
        {!configsQuery.isLoading &&
        !configsQuery.isError &&
        (configsQuery.data?.length ?? 0) === 0 ? (
          <p className="empty-hint">{t("billing.configEmpty")}</p>
        ) : null}
        <ul className="module-list">
          {(configsQuery.data ?? []).map((config) => (
            <li
              key={config.id}
              className="list-row flex flex-wrap items-start justify-between gap-3 px-3.5 py-3 sm:px-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {config.name}
                  </p>
                  <StatusBadge value={config.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatMoney(config.monthlyAmount)} / {t("billing.configPerMonth")} ·{" "}
                  {t("billing.configDueDayShort", {
                    day: config.dueDayOfMonth,
                  })}
                  {Number(config.additionalAmount) > 0
                    ? ` · +${formatMoney(config.additionalAmount)}`
                    : ""}
                </p>
                {config.description ? (
                  <p className="text-xs text-muted-foreground">
                    {config.description}
                  </p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  toggleStatus(
                    config.id,
                    config.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                  )
                }
              >
                {config.status === "ACTIVE"
                  ? t("billing.configDeactivate")
                  : t("billing.configActivate")}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
