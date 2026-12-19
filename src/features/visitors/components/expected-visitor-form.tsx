"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { textareaClassName } from "@/components/ui/control";
import { FormBusy } from "@/components/ui/form-busy";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { PhoneField } from "@/components/ui/phone-field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { indiaDateTimeLocalToIso } from "@/lib/format-date";
import { createExpectedVisitor } from "../api";
import { expectedVisitorSchema } from "../schemas";

type ExpectedVisitorFormProps = {
  societyId: string;
};

export function ExpectedVisitorForm({ societyId }: ExpectedVisitorFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [notes, setNotes] = useState("");

  function onSubmit(formData: FormData) {
    const localExpected = String(formData.get("expectedAt") || "");
    const expectedAtIso = localExpected
      ? indiaDateTimeLocalToIso(localExpected)
      : "";
    if (localExpected && !expectedAtIso) {
      setFieldErrors({ expectedAt: ["Enter a valid date and time."] });
      setStatus("error");
      setMessage("Enter a valid date and time.");
      return;
    }

    const parsed = expectedVisitorSchema.safeParse({
      visitorName: formData.get("visitorName"),
      visitorPhone: formData.get("visitorPhone"),
      purpose: formData.get("purpose"),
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
      setMessage("Check the highlighted fields.");
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        const created = await createExpectedVisitor(token, societyId, {
          visitorName: parsed.data.visitorName,
          visitorPhone: parsed.data.visitorPhone,
          purpose: parsed.data.purpose,
          expectedAt: parsed.data.expectedAt,
          ...(parsed.data.vehicleNumber
            ? { vehicleNumber: parsed.data.vehicleNumber }
            : {}),
          ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        });
        setStatus("success");
        setMessage("Visitor registered.");
        router.push(`/societies/${societyId}/visitors/${created.id}`);
        return "hold";
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Unable to register visitor.",
        );
      }
    });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        title="Register expected visitor"
        description="Linked to your active unit membership. Requests start as pending."
      />
      <AuthStatus status={status} message={message} />
      <FormBusy
        active={pending}
        label={status === "success" ? "Opening visitor…" : "Saving…"}
      >
      <form
        noValidate
        onSubmit={preservedSubmit(onSubmit)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
      >
        <Field
          id="visitor-name"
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
          id="visitor-phone"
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
          id="visitor-purpose"
          name="purpose"
          label={t("forms.purpose")}
          placeholder={t("forms.purpose")}
          required
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
          error={fieldErrors.purpose}
        />
        <Field
          id="visitor-expected"
          name="expectedAt"
          label={t("forms.expectedAt")}
          type="datetime-local"
          required
          value={expectedAt}
          onChange={(event) => setExpectedAt(event.target.value)}
          error={fieldErrors.expectedAt}
        />
        <Field
          id="visitor-vehicle"
          name="vehicleNumber"
          label={t("forms.vehicleOptional")}
          placeholder="MH12AB1234"
          value={vehicleNumber}
          onChange={(event) => setVehicleNumber(event.target.value)}
          error={fieldErrors.vehicleNumber}
        />
        <div className="space-y-1.5">
          <label
            htmlFor="visitor-notes"
            className="block text-sm font-medium text-foreground"
          >
            Notes (optional)
          </label>
          <textarea
            id="visitor-notes"
            name="notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={textareaClassName}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending
            ? status === "success"
              ? "Opening…"
              : "Saving…"
            : "Register visitor"}
        </Button>
      </form>
      </FormBusy>
    </div>
  );
}
