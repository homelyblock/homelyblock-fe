"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { controlClassName, textareaClassName } from "@/components/ui/control";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { createService, updateService } from "../api";
import { serviceFormSchema } from "../schemas";
import { SERVICE_CATEGORIES, type ServiceProvider } from "../types";

type ServiceFormProps = {
  societyId: string;
  service?: ServiceProvider;
};

export function ServiceForm({ societyId, service }: ServiceFormProps) {
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [name, setName] = useState(service?.name ?? "");
  const [category, setCategory] = useState(service?.category ?? "OTHER");
  const [description, setDescription] = useState(service?.description ?? "");
  const [contactPerson, setContactPerson] = useState(
    service?.contactPerson ?? "",
  );
  const [phone, setPhone] = useState(service?.phone ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(
    service?.whatsappNumber ?? "",
  );
  const [address, setAddress] = useState(service?.address ?? "");

  useEffect(() => {
    setName(service?.name ?? "");
    setCategory(service?.category ?? "OTHER");
    setDescription(service?.description ?? "");
    setContactPerson(service?.contactPerson ?? "");
    setPhone(service?.phone ?? "");
    setWhatsappNumber(service?.whatsappNumber ?? "");
    setAddress(service?.address ?? "");
    setFieldErrors({});
    setStatus("idle");
    setMessage(undefined);
  }, [service?.id]);

  function resetCreateFields() {
    setName("");
    setCategory("OTHER");
    setDescription("");
    setContactPerson("");
    setPhone("");
    setWhatsappNumber("");
    setAddress("");
    setFieldErrors({});
  }

  function onSubmit(formData: FormData, form: HTMLFormElement) {
    const parsed = serviceFormSchema.safeParse({
      name: formData.get("name"),
      category: formData.get("category"),
      description: formData.get("description") || undefined,
      contactPerson: formData.get("contactPerson") || undefined,
      phone: formData.get("phone"),
      whatsappNumber: formData.get("whatsappNumber") || undefined,
      address: formData.get("address") || undefined,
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
        const filled = (value: string | undefined) => {
          const trimmed = value?.trim() ?? "";
          return trimmed.length > 0 ? trimmed : undefined;
        };
        const base = {
          name: parsed.data.name,
          category: parsed.data.category as ServiceProvider["category"],
          phone: parsed.data.phone,
        };
        const saved = service
          ? await updateService(token, service.id, {
              ...base,
              description: filled(parsed.data.description) ?? null,
              contactPerson: filled(parsed.data.contactPerson) ?? null,
              whatsappNumber: filled(parsed.data.whatsappNumber) ?? null,
              address: filled(parsed.data.address) ?? null,
            })
          : await createService(token, societyId, {
              ...base,
              description: filled(parsed.data.description),
              contactPerson: filled(parsed.data.contactPerson),
              whatsappNumber: filled(parsed.data.whatsappNumber),
              address: filled(parsed.data.address),
            });
        if (!service) {
          resetCreateFields();
          form.reset();
        }
        setStatus("success");
        setMessage(service ? "Provider updated." : "Provider created.");
        router.push(`/societies/${societyId}/services/${saved.id}`);
        router.refresh();
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Unable to save service provider.",
        );
      }
    });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        title={service ? "Edit provider" : "Add provider"}
        description="Maintain a society-specific directory entry for residents to call or message."
      />
      <AuthStatus status={status} message={message} />
      <form
        noValidate
        onSubmit={preservedSubmit(onSubmit)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
      >
        <Field
          id="name"
          name="name"
          label="Provider name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
        />
        <div className="space-y-1.5">
          <label
            htmlFor="category"
            className="block text-sm font-medium text-foreground"
          >
            Category
          </label>
          <select
            id="category"
            name="category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as ServiceProvider["category"])
            }
            className={controlClassName}
          >
            {SERVICE_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {value.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="description"
            className="block text-sm font-medium text-foreground"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={textareaClassName}
          />
        </div>
        <Field
          id="contactPerson"
          name="contactPerson"
          label="Contact person"
          value={contactPerson}
          onChange={(event) => setContactPerson(event.target.value)}
          error={fieldErrors.contactPerson}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="phone"
            name="phone"
            label="Phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            error={fieldErrors.phone}
          />
          <Field
            id="whatsappNumber"
            name="whatsappNumber"
            label="WhatsApp number"
            value={whatsappNumber}
            onChange={(event) => setWhatsappNumber(event.target.value)}
            error={fieldErrors.whatsappNumber}
          />
        </div>
        <Field
          id="address"
          name="address"
          label="Address"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          error={fieldErrors.address}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : service ? "Save changes" : "Create provider"}
        </Button>
      </form>
    </div>
  );
}
