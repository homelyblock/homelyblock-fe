"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  controlClassName,
  primaryActionClassName,
} from "@/components/ui/control";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import {
  fetchMaintenanceConfigs,
  generateBills,
  previewBills,
  publishPeriod,
  type GenerateBillsResult,
} from "../api";
import { formatMoney, formatPeriod } from "../format";

type GenerateBillsPanelProps = {
  societyId: string;
};

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export function GenerateBillsPanel({ societyId }: GenerateBillsPanelProps) {
  const { t, intl } = useI18n();
  const now = useMemo(() => new Date(), []);
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [preview, setPreview] = useState<GenerateBillsResult | null>(null);
  const [generated, setGenerated] = useState<GenerateBillsResult | null>(null);
  const [configId, setConfigId] = useState("");
  const [lastPeriod, setLastPeriod] = useState<{
    year: number;
    month: number;
  } | null>(null);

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

  const activeConfigs = (configsQuery.data ?? []).filter(
    (config) => config.status === "ACTIVE",
  );
  const selectedConfigId =
    configId && activeConfigs.some((config) => config.id === configId)
      ? configId
      : (activeConfigs[0]?.id ?? "");

  function run(
    mode: "preview" | "generate" | "publish",
    formData: FormData,
  ) {
    const nextConfigId = String(formData.get("configId") ?? "");
    const periodYear = Number(formData.get("periodYear"));
    const periodMonth = Number(formData.get("periodMonth"));
    const discountAmount = String(formData.get("discountAmount") ?? "").trim();

    if (mode !== "publish" && !nextConfigId) {
      setStatus("error");
      setMessage(t("billing.generateNeedConfig"));
      return;
    }
    if (
      !Number.isInteger(periodYear) ||
      !Number.isInteger(periodMonth) ||
      periodMonth < 1 ||
      periodMonth > 12
    ) {
      setStatus("error");
      setMessage(t("billing.generateNeedPeriod"));
      return;
    }
    if (discountAmount && !/^\d+(\.\d{1,2})?$/.test(discountAmount)) {
      setStatus("error");
      setMessage(t("billing.generateNeedDiscount"));
      return;
    }

    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }

        setLastPeriod({ year: periodYear, month: periodMonth });

        if (mode === "publish") {
          const result = await publishPeriod(
            token,
            societyId,
            periodYear,
            periodMonth,
          );
          setStatus("success");
          setMessage(
            t("billing.generatePublished", {
              count: result.publishedCount,
              period: formatPeriod(periodYear, periodMonth),
            }),
          );
          return;
        }

        const payload = {
          configId: nextConfigId,
          periodYear,
          periodMonth,
          discountAmount: discountAmount || undefined,
        };

        if (mode === "preview") {
          const result = await previewBills(token, societyId, payload);
          setPreview(result);
          setGenerated(null);
          setStatus("success");
          setMessage(
            t("billing.generatePreviewReady", {
              created: result.createdCount,
              existing: result.alreadyExisting ?? 0,
              skipped: result.skippedIneligible ?? 0,
            }),
          );
          return;
        }

        const result = await generateBills(token, societyId, payload);
        setGenerated(result);
        setPreview(null);
        setStatus("success");
        setMessage(
          t("billing.generateCreated", {
            created: result.createdCount,
            existing: result.alreadyExisting ?? 0,
            skipped: result.skippedIneligible ?? 0,
            failed: result.failed.length,
          }),
        );
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("billing.generateFailed"),
        );
      }
    });
  }

  const resultItems = preview ?? generated;
  const invoicesHref = `/societies/${societyId}/billing`;
  const showInvoicesCta = Boolean(generated) || (status === "success" && lastPeriod);

  return (
    <div className="module-stack">
      <PageHeader
        title={t("work.generateBills")}
        description={t("billing.generateHelp")}
      />

      <ol className="surface-card grid gap-2 px-3 py-3 text-sm text-muted-foreground sm:grid-cols-3 sm:px-4 sm:py-3.5">
        <li>
          <span className="font-semibold text-foreground">1. </span>
          {t("billing.generateStepPreview")}
        </li>
        <li>
          <span className="font-semibold text-foreground">2. </span>
          {t("billing.generateStepDrafts")}
        </li>
        <li>
          <span className="font-semibold text-foreground">3. </span>
          {t("billing.generateStepPublish")}
        </li>
      </ol>

      <AuthStatus status={status} message={message} />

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
      {!configsQuery.isLoading && activeConfigs.length === 0 ? (
        <p className="empty-hint">
          {t("billing.generateNoConfig")}{" "}
          <Link
            href={`/societies/${societyId}/billing/config`}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t("billing.flowConfig")}
          </Link>
        </p>
      ) : null}

      <form
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="space-y-1.5">
          <label
            htmlFor="configId"
            className="block text-sm font-medium text-foreground"
          >
            {t("billing.flowConfig")}
          </label>
          <select
            id="configId"
            name="configId"
            className={controlClassName}
            value={selectedConfigId}
            onChange={(event) => setConfigId(event.target.value)}
          >
            <option value="" disabled>
              {t("billing.generateSelectConfig")}
            </option>
            {activeConfigs.map((config) => (
              <option key={config.id} value={config.id}>
                {config.name} · {formatMoney(config.monthlyAmount)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            id="periodYear"
            name="periodYear"
            label={t("billing.generateYear")}
            type="number"
            defaultValue={now.getFullYear()}
          />
          <div className="space-y-1.5">
            <label
              htmlFor="periodMonth"
              className="block text-sm font-medium text-foreground"
            >
              {t("billing.generateMonth")}
            </label>
            <select
              id="periodMonth"
              name="periodMonth"
              defaultValue={now.getMonth() + 1}
              className={controlClassName}
            >
              {MONTHS.map((month) => (
                <option key={month} value={month}>
                  {new Date(Date.UTC(2000, month - 1, 1)).toLocaleString(
                    intl,
                    { month: "long", timeZone: "UTC" },
                  )}
                </option>
              ))}
            </select>
          </div>
          <Field
            id="discountAmount"
            name="discountAmount"
            label={t("billing.generateDiscount")}
            inputMode="decimal"
            placeholder="0.00"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pending || activeConfigs.length === 0}
            aria-busy={pending}
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (!form || pending) return;
              run("preview", new FormData(form));
            }}
          >
            {t("billing.generatePreview")}
          </Button>
          <Button
            type="button"
            disabled={pending || activeConfigs.length === 0}
            aria-busy={pending}
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (!form || pending) return;
              run("generate", new FormData(form));
            }}
          >
            {t("billing.generateDrafts")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            aria-busy={pending}
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (!form || pending) return;
              run("publish", new FormData(form));
            }}
          >
            {t("billing.generatePublish")}
          </Button>
        </div>
      </form>

      {showInvoicesCta && !resultItems ? (
        <div className="flex justify-end">
          <Link href={invoicesHref} className={primaryActionClassName}>
            {t("billing.generateViewInvoices")}
          </Link>
        </div>
      ) : null}

      {resultItems ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {preview
                ? t("billing.generatePreviewTitle")
                : t("billing.generateDraftsTitle")}
            </h3>
            {showInvoicesCta ? (
              <Link href={invoicesHref} className={primaryActionClassName}>
                {t("billing.generateViewInvoices")}
              </Link>
            ) : null}
          </div>
          <ul className="module-list">
            {resultItems.items.map((bill, index) => (
              <li
                key={bill.id || `${bill.unitId}-${index}`}
                className="list-row px-3.5 py-3 text-sm text-foreground sm:px-4"
              >
                <span className="font-medium">
                  {bill.buildingCode ?? "—"}-{bill.unitNumber ?? "—"}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  · {formatMoney(bill.totalAmount)}
                  {bill.invoiceNumber ? ` · ${bill.invoiceNumber}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
