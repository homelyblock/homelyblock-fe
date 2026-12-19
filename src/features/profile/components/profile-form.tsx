"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormBusy } from "@/components/ui/form-busy";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { PhoneField } from "@/components/ui/phone-field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fieldErrorMap, focusFirstInvalid, preservedSubmit } from "@/lib/form-submit";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import { updateProfile } from "../api";
import { profileFormSchema } from "../schemas";
import type { Profile } from "../types";

type ProfileFormProps = {
  profile: Profile;
};

export function ProfileForm({ profile }: ProfileFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function onSubmit(formData: FormData, form: HTMLFormElement) {
    const parsed = profileFormSchema.safeParse({
      displayName: formData.get("displayName"),
      phone: formData.get("phone") ?? "",
    });

    if (!parsed.success) {
      const next = fieldErrorMap(parsed.error.flatten().fieldErrors);
      setFieldErrors(next);
      setStatus("error");
      setMessage("Check the highlighted fields.");
      focusFirstInvalid(form, next);
      return;
    }

    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        await updateProfile(token, {
          displayName: parsed.data.displayName,
          phone: parsed.data.phone,
        });
        setStatus("success");
        setMessage("Profile updated.");
        router.push("/profile");
        return "hold";
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Unable to update profile.",
        );
      }
    });
  }

  return (
    <FormBusy
      active={pending}
      label={status === "success" ? "Opening profile…" : t("profile.saving")}
    >
    <form
      noValidate
      onSubmit={preservedSubmit(onSubmit)}
      className="form-section"
    >
      <Field
        id="displayName"
        name="displayName"
        label={t("profile.displayName")}
        placeholder={t("auth.fullNamePlaceholder")}
        autoComplete="name"
        defaultValue={profile.displayName}
        error={fieldErrors.displayName}
        required
      />
      <Field
        id="email"
        name="email"
        label={t("profile.email")}
        defaultValue={profile.email ?? ""}
        disabled
        readOnly
      />
      <p className="-mt-2 text-xs text-muted-foreground">
        {t("profile.emailHint")}
      </p>
      <PhoneField
        id="phone"
        name="phone"
        label={t("profile.phone")}
        defaultValue={profile.phone ?? ""}
        error={fieldErrors.phone}
        placeholder={t("validation.phonePlaceholder")}
        description={t("validation.phoneIndian")}
      />
      <AuthStatus status={status} message={message} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? status === "success"
              ? "Opening…"
              : t("profile.saving")
            : t("profile.save")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => router.push("/profile")}
        >
          {t("common.cancel")}
        </Button>
      </div>
    </form>
    </FormBusy>
  );
}
