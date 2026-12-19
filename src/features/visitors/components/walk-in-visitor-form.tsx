"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useQuery } from "@tanstack/react-query";
import { preservedSubmit } from "@/lib/form-submit";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { OptionSearch } from "@/components/ui/option-search";
import { Button } from "@/components/ui/button";
import { controlClassName, textareaClassName } from "@/components/ui/control";
import { FormBusy } from "@/components/ui/form-busy";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { PhoneField } from "@/components/ui/phone-field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchUnits } from "@/features/society-structure/api";
import { formatUnitLabel } from "@/features/society-structure/unit-label";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { indiaDateTimeLocalToIso } from "@/lib/format-date";
import { createWalkInVisitor } from "../api";
import { walkInVisitorSchema } from "../schemas";

type WalkInVisitorFormProps = {
  societyId: string;
};

export function WalkInVisitorForm({ societyId }: WalkInVisitorFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [unitSearch, setUnitSearch] = useState("");
  const [unitId, setUnitId] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [notes, setNotes] = useState("");

  const unitsQuery = useQuery({
    queryKey: ["units", societyId, "all", unitSearch],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
      }
      return fetchUnits(token, societyId, {
        limit: 100,
        ...(unitSearch.trim() ? { q: unitSearch.trim() } : {}),
      });
    },
  });

  function onSubmit(formData: FormData) {
    const localExpected = String(formData.get("expectedAt") || "");
    const expectedAtIso = localExpected
      ? indiaDateTimeLocalToIso(localExpected)
      : "";
    if (localExpected && !expectedAtIso) {
      setFieldErrors({ expectedAt: [t("validation.validDate")] });
      setStatus("error");
      setMessage(t("validation.validDate"));
      return;
    }

    const parsed = walkInVisitorSchema.safeParse({
      unitId: String(formData.get("unitId") ?? ""),
      visitorName: String(formData.get("visitorName") ?? ""),
      visitorPhone: String(formData.get("visitorPhone") ?? ""),
      purpose: String(formData.get("purpose") ?? ""),
      expectedAt: expectedAtIso,
      vehicleNumber: formData.get("vehicleNumber") || "",
      notes: formData.get("notes") || "",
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
          throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
        }
        const created = await createWalkInVisitor(token, societyId, {
          unitId: parsed.data.unitId,
          visitorName: parsed.data.visitorName,
          visitorPhone: parsed.data.visitorPhone,
          purpose: parsed.data.purpose,
          ...(parsed.data.expectedAt
            ? { expectedAt: parsed.data.expectedAt }
            : {}),
          ...(parsed.data.vehicleNumber
            ? { vehicleNumber: parsed.data.vehicleNumber }
            : {}),
          ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        });
        setStatus("success");
        setMessage(t("feedback.walkInRegistered"));
        router.push(`/societies/${societyId}/visitors/${created.id}`);
        return "hold";
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("work.walkInFailed"),
        );
      }
    });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        title={t("work.walkInTitle")}
        description={t("work.walkInHelp")}
      />
      <AuthStatus status={status} message={message} />
      <FormBusy
        active={pending}
        label={status === "success" ? "Opening visitor…" : t("common.saving")}
      >
      <form
        noValidate
        onSubmit={preservedSubmit(onSubmit)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="walkin-unit"
            className="block text-sm font-medium text-foreground"
          >
            {t("work.unit")}
          </label>
          <OptionSearch
            id="walkin-unit-search"
            label={t("work.findUnit")}
            value={unitSearch}
            onChange={setUnitSearch}
            total={unitsQuery.data?.total}
            shown={unitsQuery.data?.items.length}
            requireSubmit
          />
          <select
            id="walkin-unit"
            name="unitId"
            value={unitId}
            onChange={(event) => setUnitId(event.target.value)}
            className={controlClassName}
          >
            <option value="" disabled>
              {t("work.selectUnit")}
            </option>
            {(unitsQuery.data?.items ?? []).map((unit) => (
              <option key={unit.id} value={unit.id}>
                {formatUnitLabel(unit)}
              </option>
            ))}
          </select>
          {unitsQuery.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {unitsQuery.error instanceof ApiError
                ? unitsQuery.error.message
                : t("directory.unitsFailed")}
            </p>
          ) : null}
          {fieldErrors.unitId?.length ? (
            <p className="text-sm text-destructive">{t("validation.selectUnit")}</p>
          ) : null}
        </div>

        <Field
          id="walkin-name"
          name="visitorName"
          label={t("forms.visitorName")}
          placeholder={t("forms.visitorName")}
          autoComplete="name"
          required
          value={visitorName}
          onChange={(event) => setVisitorName(event.target.value)}
          error={fieldErrors.visitorName}
        />
        <PhoneField
          id="walkin-phone"
          name="visitorPhone"
          label={t("forms.phone")}
          required
          placeholder={t("validation.phonePlaceholder")}
          description={t("validation.phoneIndian")}
          value={visitorPhone}
          onChange={(event) => setVisitorPhone(event.target.value)}
          error={fieldErrors.visitorPhone}
        />
        <Field
          id="walkin-purpose"
          name="purpose"
          label={t("forms.purpose")}
          placeholder={t("forms.purpose")}
          required
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
          error={fieldErrors.purpose}
        />
        <Field
          id="walkin-expected"
          name="expectedAt"
          label={t("forms.expectedOptional")}
          type="datetime-local"
          value={expectedAt}
          onChange={(event) => setExpectedAt(event.target.value)}
          error={fieldErrors.expectedAt}
        />
        <Field
          id="walkin-vehicle"
          name="vehicleNumber"
          label={t("forms.vehicleOptional")}
          placeholder="MH12AB1234"
          value={vehicleNumber}
          onChange={(event) => setVehicleNumber(event.target.value)}
          error={fieldErrors.vehicleNumber}
        />
        <div className="space-y-1.5">
          <label
            htmlFor="walkin-notes"
            className="block text-sm font-medium text-foreground"
          >
            {t("work.notesOptional")}
          </label>
          <textarea
            id="walkin-notes"
            name="notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={textareaClassName}
          />
        </div>
        <Button type="submit" disabled={pending || unitsQuery.isError}>
          {pending
            ? status === "success"
              ? "Opening…"
              : t("common.saving")
            : t("work.registerWalkIn")}
        </Button>
      </form>
      </FormBusy>
    </div>
  );
}
