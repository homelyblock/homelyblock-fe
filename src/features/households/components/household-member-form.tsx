"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { controlClassName } from "@/components/ui/control";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormBusy } from "@/components/ui/form-busy";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { PhoneField } from "@/components/ui/phone-field";
import { localIndianMobile } from "@/lib/indian-phone";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import {
  createOwnHouseholdMember,
  deactivateHouseholdMember,
  updateHouseholdMember,
} from "../api";
import { householdMemberFormSchema } from "../schemas";
import {
  HOUSEHOLD_RELATIONSHIPS,
  type HouseholdMember,
  type HouseholdRelationship,
} from "../types";

export function HouseholdCreateIntro() {
  const { t } = useI18n();
  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight text-foreground">
        {t("work.addHouseholdTitle")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("work.addHouseholdBody")}</p>
    </div>
  );
}

type HouseholdMemberFormProps = {
  societyId: string;
  member?: HouseholdMember;
};

export function HouseholdMemberForm({
  societyId,
  member,
}: HouseholdMemberFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [name, setName] = useState(member?.name ?? "");
  const [relationship, setRelationship] = useState<HouseholdRelationship>(
    member?.relationship ?? "OTHER",
  );
  const [phone, setPhone] = useState(localIndianMobile(member?.phone));
  const [email, setEmail] = useState(member?.email ?? "");

  useEffect(() => {
    setName(member?.name ?? "");
    setRelationship(member?.relationship ?? "OTHER");
    setPhone(localIndianMobile(member?.phone));
    setEmail(member?.email ?? "");
    setFieldErrors({});
    setStatus("idle");
    setMessage(undefined);
  }, [member?.id]);

  function onSubmit(formData: FormData) {
    const parsed = householdMemberFormSchema.safeParse({
      name: formData.get("name"),
      relationship: formData.get("relationship"),
      phone: formData.get("phone") ?? "",
      email: formData.get("email") ?? "",
    });

    if (!parsed.success) {
      const next: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(
        parsed.error.flatten().fieldErrors,
      )) {
        if (value?.length) next[key] = value;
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
        if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        if (member) {
          await updateHouseholdMember(token, member.id, {
            name: parsed.data.name,
            relationship: parsed.data.relationship,
            phone: parsed.data.phone,
            email: parsed.data.email ?? null,
          });
        } else {
          await createOwnHouseholdMember(token, societyId, {
            name: parsed.data.name,
            relationship: parsed.data.relationship,
            phone: parsed.data.phone,
            ...(parsed.data.email ? { email: parsed.data.email } : {}),
          });
        }
        setStatus("success");
        setMessage(member ? "Member updated." : "Member added.");
        router.push(`/societies/${societyId}/household`);
        return "hold";
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Unable to save household member.",
        );
      }
    });
  }

  function onDeactivate() {
    if (!member) return;
    setConfirmDeactivate(false);
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        await deactivateHouseholdMember(token, member.id);
        setStatus("success");
        setMessage("Member deactivated.");
        router.push(`/societies/${societyId}/household`);
        return "hold";
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Unable to deactivate member.",
        );
      }
    });
  }

  return (
    <>
      <FormBusy
        active={pending}
        label={status === "success" ? "Opening household…" : "Saving…"}
      >
      <form
        noValidate
        onSubmit={preservedSubmit(onSubmit)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
      >
        <Field
          id="name"
          name="name"
          label="Name"
          placeholder="Full name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
          required
        />
        <div className="space-y-1.5">
          <label
            htmlFor="relationship"
            className="block text-sm font-medium text-foreground"
          >
            {t("work.relationship")}
          </label>
          <select
            id="relationship"
            name="relationship"
            value={relationship}
            onChange={(event) =>
              setRelationship(event.target.value as HouseholdRelationship)
            }
            className={controlClassName}
            aria-invalid={Boolean(fieldErrors.relationship?.length)}
          >
            {HOUSEHOLD_RELATIONSHIPS.map((value) => (
              <option key={value} value={value}>
                {t(`status.${value}`)}
              </option>
            ))}
          </select>
          {fieldErrors.relationship?.length ? (
            <p className="text-sm text-destructive">
              {fieldErrors.relationship[0]}
            </p>
          ) : null}
        </div>
        <PhoneField
          id="phone"
          name="phone"
          label="Mobile number"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          error={fieldErrors.phone}
          required
        />
        <Field
          id="email"
          name="email"
          label="Email (optional)"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />
        <AuthStatus status={status} message={message} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending
              ? status === "success"
                ? "Opening…"
                : "Saving…"
              : member
                ? "Save changes"
                : "Add member"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => router.push(`/societies/${societyId}/household`)}
          >
            Cancel
          </Button>
          {member?.isActive ? (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirmDeactivate(true)}
            >
              Deactivate
            </Button>
          ) : null}
        </div>
      </form>
      </FormBusy>
      <ConfirmDialog
        open={confirmDeactivate}
        title={member ? `Deactivate ${member.name}?` : "Deactivate member?"}
        description="They will be hidden from active occupancy."
        confirmLabel="Deactivate"
        pending={pending}
        onCancel={() => setConfirmDeactivate(false)}
        onConfirm={onDeactivate}
      />
    </>
  );
}
