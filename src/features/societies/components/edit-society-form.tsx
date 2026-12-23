"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useQueryClient } from "@tanstack/react-query";
import { preservedSubmit } from "@/lib/form-submit";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { controlClassName } from "@/components/ui/control";
import { FormBusy } from "@/components/ui/form-busy";
import { Field } from "@/features/auth/components/field";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { updateSociety } from "../api";
import type { SocietyDetail, SocietyStatus } from "../types";

type EditSocietyFormProps = {
  society: SocietyDetail;
  onCancel: () => void;
  onSaved: () => void;
};

export function EditSocietyForm({
  society,
  onCancel,
  onSaved,
}: EditSocietyFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error">("idle");
  const [message, setMessage] = useState<string | undefined>();

  function onSubmit(formData: FormData) {
    const name = String(formData.get("name") ?? "").trim();
    if (name.length < 2) {
      setStatus("error");
      setMessage(t("societyForm.nameTooShort"));
      return;
    }

    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
        }

        await updateSociety(token, society.id, {
          name,
          addressLine1: String(formData.get("addressLine1") ?? "").trim() || null,
          addressLine2: String(formData.get("addressLine2") ?? "").trim() || null,
          city: String(formData.get("city") ?? "").trim() || null,
          state: String(formData.get("state") ?? "").trim() || null,
          postalCode: String(formData.get("postalCode") ?? "").trim() || null,
          status: String(formData.get("status")) as SocietyStatus,
        });

        await queryClient.invalidateQueries({
          queryKey: ["society", society.id],
        });
        await queryClient.invalidateQueries({ queryKey: ["societies"] });
        // The society name in the sidebar and top bar comes from the server.
        router.refresh();
        onSaved();
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("societyForm.updateFailed"),
        );
      }
    });
  }

  if (!("addressLine1" in society)) {
    return null;
  }

  return (
    <FormBusy active={pending} label={t("societyForm.saving")}>
    <form noValidate onSubmit={preservedSubmit(onSubmit)} className="space-y-4">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">
        {t("work.editSociety")}
      </h2>
      <AuthStatus status={status} message={message} />
      <Field
        id="edit-name"
        name="name"
        label={t("societyForm.name")}
        defaultValue={society.name}
        required
      />
      <Field
        id="edit-addressLine1"
        name="addressLine1"
        label={t("societyForm.address1")}
        defaultValue={society.addressLine1 ?? ""}
      />
      <Field
        id="edit-addressLine2"
        name="addressLine2"
        label={t("societyForm.address2")}
        defaultValue={society.addressLine2 ?? ""}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          id="edit-city"
          name="city"
          label={t("societyForm.city")}
          defaultValue={society.city ?? ""}
        />
        <Field
          id="edit-state"
          name="state"
          label={t("societyForm.state")}
          defaultValue={society.state ?? ""}
        />
        <Field
          id="edit-postalCode"
          name="postalCode"
          label={t("societyForm.postalCode")}
          defaultValue={society.postalCode ?? ""}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="edit-status" className="block text-sm font-medium text-foreground">
          {t("societyForm.status")}
        </label>
        <select
          id="edit-status"
          name="status"
          defaultValue={society.status}
          className={controlClassName}
        >
          <option value="ACTIVE">{t("status.ACTIVE")}</option>
          <option value="ARCHIVED">{t("status.ARCHIVED")}</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? t("societyForm.saving") : t("societyForm.save")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onCancel}
        >
          {t("common.cancel")}
        </Button>
      </div>
    </form>
    </FormBusy>
  );
}
