"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { controlClassName, textareaClassName } from "@/components/ui/control";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { createService, updateService } from "../api";
import { serviceFormSchema } from "../schemas";
import {
  DOMESTIC_CATEGORIES,
  VENDOR_CATEGORIES,
  type ProviderKind,
  type ServiceProvider,
} from "../types";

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
  const [providerKind, setProviderKind] = useState<ProviderKind>(
    service?.providerKind ?? "VENDOR",
  );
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
  const [currentAddress, setCurrentAddress] = useState(
    service?.currentAddress ?? "",
  );
  const [permanentAddress, setPermanentAddress] = useState(
    service?.permanentAddress ?? "",
  );
  const [emergencyContactName, setEmergencyContactName] = useState(
    service?.emergencyContactName ?? "",
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    service?.emergencyContactPhone ?? "",
  );

  const categories = useMemo(
    () => (providerKind === "HOUSEHOLD_STAFF" ? DOMESTIC_CATEGORIES : VENDOR_CATEGORIES),
    [providerKind],
  );

  useEffect(() => {
    setName(service?.name ?? "");
    setProviderKind(service?.providerKind ?? "VENDOR");
    setCategory(service?.category ?? "OTHER");
    setDescription(service?.description ?? "");
    setContactPerson(service?.contactPerson ?? "");
    setPhone(service?.phone ?? "");
    setWhatsappNumber(service?.whatsappNumber ?? "");
    setAddress(service?.address ?? "");
    setCurrentAddress(service?.currentAddress ?? "");
    setPermanentAddress(service?.permanentAddress ?? "");
    setEmergencyContactName(service?.emergencyContactName ?? "");
    setEmergencyContactPhone(service?.emergencyContactPhone ?? "");
    setFieldErrors({});
    setStatus("idle");
    setMessage(undefined);
  }, [service?.id]);

  function resetCreateFields() {
    setName("");
    setProviderKind("VENDOR");
    setCategory("OTHER");
    setDescription("");
    setContactPerson("");
    setPhone("");
    setWhatsappNumber("");
    setAddress("");
    setCurrentAddress("");
    setPermanentAddress("");
    setEmergencyContactName("");
    setEmergencyContactPhone("");
    setFieldErrors({});
  }

  function onSubmit(formData: FormData, form: HTMLFormElement) {
    const parsed = serviceFormSchema.safeParse({
      name: formData.get("name"),
      providerKind: formData.get("providerKind") || "VENDOR",
      category: formData.get("category"),
      description: formData.get("description") || undefined,
      contactPerson: formData.get("contactPerson") || undefined,
      phone: formData.get("phone"),
      whatsappNumber: formData.get("whatsappNumber") || undefined,
      address: formData.get("address") || undefined,
      currentAddress: formData.get("currentAddress") || undefined,
      permanentAddress: formData.get("permanentAddress") || undefined,
      emergencyContactName: formData.get("emergencyContactName") || undefined,
      emergencyContactPhone: formData.get("emergencyContactPhone") || undefined,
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
          providerKind: parsed.data.providerKind,
          category: parsed.data.category as ServiceProvider["category"],
          phone: parsed.data.phone,
        };
        const optional = {
          description: filled(parsed.data.description),
          contactPerson: filled(parsed.data.contactPerson),
          whatsappNumber: filled(parsed.data.whatsappNumber),
          address: filled(parsed.data.address),
          currentAddress: filled(parsed.data.currentAddress),
          permanentAddress: filled(parsed.data.permanentAddress),
          emergencyContactName: filled(parsed.data.emergencyContactName),
          emergencyContactPhone: filled(parsed.data.emergencyContactPhone),
        };
        const saved = service
          ? await updateService(token, service.id, {
              ...base,
              description: optional.description ?? null,
              contactPerson: optional.contactPerson ?? null,
              whatsappNumber: optional.whatsappNumber ?? null,
              address: optional.address ?? null,
              currentAddress: optional.currentAddress ?? null,
              permanentAddress: optional.permanentAddress ?? null,
              emergencyContactName: optional.emergencyContactName ?? null,
              emergencyContactPhone: optional.emergencyContactPhone ?? null,
            })
          : await createService(token, societyId, { ...base, ...optional });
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
        description="Vendors for the society directory, or household staff with optional personal details."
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="providerKind"
              className="block text-sm font-medium text-foreground"
            >
              Kind
            </label>
            <select
              id="providerKind"
              name="providerKind"
              value={providerKind}
              onChange={(event) => {
                const next = event.target.value as ProviderKind;
                setProviderKind(next);
                setCategory(next === "HOUSEHOLD_STAFF" ? "COOK" : "OTHER");
              }}
              className={controlClassName}
            >
              <option value="VENDOR">Vendor</option>
              <option value="HOUSEHOLD_STAFF">Household staff</option>
            </select>
          </div>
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
              {categories.map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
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
          label="Business address"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          error={fieldErrors.address}
        />
        {providerKind === "HOUSEHOLD_STAFF" ? (
          <div className="space-y-4 border-t border-border/60 pt-4">
            <p className="text-sm font-medium text-foreground">
              Optional personal details
            </p>
            <Field
              id="currentAddress"
              name="currentAddress"
              label="Current address"
              value={currentAddress}
              onChange={(event) => setCurrentAddress(event.target.value)}
              error={fieldErrors.currentAddress}
            />
            <Field
              id="permanentAddress"
              name="permanentAddress"
              label="Permanent address"
              value={permanentAddress}
              onChange={(event) => setPermanentAddress(event.target.value)}
              error={fieldErrors.permanentAddress}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="emergencyContactName"
                name="emergencyContactName"
                label="Emergency contact name"
                value={emergencyContactName}
                onChange={(event) => setEmergencyContactName(event.target.value)}
                error={fieldErrors.emergencyContactName}
              />
              <Field
                id="emergencyContactPhone"
                name="emergencyContactPhone"
                label="Emergency contact phone"
                value={emergencyContactPhone}
                onChange={(event) =>
                  setEmergencyContactPhone(event.target.value)
                }
                error={fieldErrors.emergencyContactPhone}
              />
            </div>
          </div>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : service ? "Save changes" : "Create provider"}
        </Button>
      </form>
    </div>
  );
}
