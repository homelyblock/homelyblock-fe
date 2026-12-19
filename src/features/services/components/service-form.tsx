"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { preservedSubmit } from "@/lib/form-submit";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  compactControlClassName,
  compactTextareaClassName,
  fieldLabelClassName,
} from "@/components/ui/control";
import { FormBusy } from "@/components/ui/form-busy";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { PhoneField } from "@/components/ui/phone-field";
import { localIndianMobile } from "@/lib/indian-phone";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import {
  createService,
  fetchServiceIdentityDocuments,
  updateService,
  uploadServiceIdentityDocument,
} from "../api";
import {
  IdentityDocumentsPanel,
  type StagedIdentityUpload,
} from "./identity-documents-panel";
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

function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2.5 border-t border-border/50 pt-3.5 first:border-t-0 first:pt-0">
      <h2 className="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        {title}
      </h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

export function ServiceForm({ societyId, service }: ServiceFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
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
  const [phone, setPhone] = useState(localIndianMobile(service?.phone));
  const [whatsappNumber, setWhatsappNumber] = useState(
    localIndianMobile(service?.whatsappNumber),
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
    localIndianMobile(service?.emergencyContactPhone),
  );
  const [stagedUploads, setStagedUploads] = useState<StagedIdentityUpload[]>(
    [],
  );

  const isHouseholdStaff = providerKind === "HOUSEHOLD_STAFF";
  const docsQuery = useQuery({
    queryKey: ["service-identity-documents", service?.id],
    enabled: Boolean(service?.id),
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchServiceIdentityDocuments(token, service!.id);
    },
  });

  const categories = useMemo(
    () => (isHouseholdStaff ? DOMESTIC_CATEGORIES : VENDOR_CATEGORIES),
    [isHouseholdStaff],
  );

  useEffect(() => {
    setName(service?.name ?? "");
    setProviderKind(service?.providerKind ?? "VENDOR");
    setCategory(service?.category ?? "OTHER");
    setDescription(service?.description ?? "");
    setContactPerson(service?.contactPerson ?? "");
    setPhone(localIndianMobile(service?.phone));
    setWhatsappNumber(localIndianMobile(service?.whatsappNumber));
    setAddress(service?.address ?? "");
    setCurrentAddress(service?.currentAddress ?? "");
    setPermanentAddress(service?.permanentAddress ?? "");
    setEmergencyContactName(service?.emergencyContactName ?? "");
    setEmergencyContactPhone(localIndianMobile(service?.emergencyContactPhone));
    setFieldErrors({});
    setStatus("idle");
    setMessage(undefined);
  }, [service?.id]);

  function onSubmit(formData: FormData) {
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
          currentAddress: isHouseholdStaff
            ? filled(parsed.data.currentAddress)
            : undefined,
          permanentAddress: isHouseholdStaff
            ? filled(parsed.data.permanentAddress)
            : undefined,
          emergencyContactName: isHouseholdStaff
            ? filled(parsed.data.emergencyContactName)
            : undefined,
          emergencyContactPhone: isHouseholdStaff
            ? filled(parsed.data.emergencyContactPhone)
            : undefined,
        };
        const saved = service
          ? await updateService(token, service.id, { ...base, ...optional })
          : await createService(token, societyId, { ...base, ...optional });

        let uploadWarning: string | undefined;
        if (!service && stagedUploads.length > 0) {
          try {
            for (const item of stagedUploads) {
              await uploadServiceIdentityDocument(token, saved.id, {
                file: item.file,
                documentType: item.documentType,
                consent: item.consent,
                displayLastFour: item.displayLastFour,
                documentSide: item.documentSide,
              });
            }
            setStagedUploads([]);
          } catch (uploadError) {
            uploadWarning =
              uploadError instanceof ApiError
                ? `Provider saved, but a document failed to upload: ${uploadError.message}`
                : "Provider saved, but one or more documents failed to upload.";
          }
        }

        if (service) {
          await queryClient.invalidateQueries({
            queryKey: ["service-identity-documents", service.id],
          });
        }

        setStatus(uploadWarning ? "error" : "success");
        setMessage(
          uploadWarning ??
            (service ? "Provider updated." : "Provider created."),
        );
        router.push(`/societies/${societyId}/services/${saved.id}`);
        return "hold";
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
    <div className="space-y-3">
      <AuthStatus status={status} message={message} />
      <FormBusy
        active={pending}
        label={status === "success" ? "Opening provider…" : "Saving…"}
      >
        <form
          noValidate
          onSubmit={preservedSubmit(onSubmit)}
          className="surface-card space-y-0 px-3.5 py-3.5 sm:px-4 sm:py-4"
        >
          <FormSection title="Basic details">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <label htmlFor="providerKind" className={fieldLabelClassName}>
                  Kind
                </label>
                <select
                  id="providerKind"
                  name="providerKind"
                  value={providerKind}
                  disabled={pending}
                  onChange={(event) => {
                    const next = event.target.value as ProviderKind;
                    setProviderKind(next);
                    setCategory(next === "HOUSEHOLD_STAFF" ? "COOK" : "OTHER");
                  }}
                  className={compactControlClassName}
                >
                  <option value="VENDOR">Vendor</option>
                  <option value="HOUSEHOLD_STAFF">Household staff</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="category" className={fieldLabelClassName}>
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  value={category}
                  disabled={pending}
                  onChange={(event) =>
                    setCategory(
                      event.target.value as ServiceProvider["category"],
                    )
                  }
                  className={compactControlClassName}
                >
                  {categories.map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                id="name"
                name="name"
                label="Name"
                placeholder="Provider or staff name"
                value={name}
                disabled={pending}
                required
                className={compactControlClassName}
                onChange={(event) => setName(event.target.value)}
                error={fieldErrors.name}
              />
              <Field
                id="contactPerson"
                name="contactPerson"
                label="Contact person"
                value={contactPerson}
                disabled={pending}
                className={compactControlClassName}
                onChange={(event) => setContactPerson(event.target.value)}
                error={fieldErrors.contactPerson}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="description" className={fieldLabelClassName}>
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={2}
                value={description}
                disabled={pending}
                onChange={(event) => setDescription(event.target.value)}
                className={compactTextareaClassName}
                placeholder="Short note about services offered"
              />
            </div>
          </FormSection>

          <FormSection title="Contact & address">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              <PhoneField
                id="phone"
                name="phone"
                label="Phone"
                value={phone}
                disabled={pending}
                required
                className={compactControlClassName}
                onChange={(event) => setPhone(event.target.value)}
                error={fieldErrors.phone}
              />
              <PhoneField
                id="whatsappNumber"
                name="whatsappNumber"
                label="WhatsApp"
                value={whatsappNumber}
                disabled={pending}
                className={compactControlClassName}
                onChange={(event) => setWhatsappNumber(event.target.value)}
                error={fieldErrors.whatsappNumber}
              />
              <Field
                id="address"
                name="address"
                label={isHouseholdStaff ? "Address" : "Business address"}
                value={address}
                disabled={pending}
                className={compactControlClassName}
                onChange={(event) => setAddress(event.target.value)}
                error={fieldErrors.address}
              />
            </div>
          </FormSection>

          {isHouseholdStaff ? (
            <FormSection title="Personal details">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Field
                  id="currentAddress"
                  name="currentAddress"
                  label="Current address"
                  value={currentAddress}
                  disabled={pending}
                  className={compactControlClassName}
                  onChange={(event) => setCurrentAddress(event.target.value)}
                  error={fieldErrors.currentAddress}
                />
                <Field
                  id="permanentAddress"
                  name="permanentAddress"
                  label="Permanent address"
                  value={permanentAddress}
                  disabled={pending}
                  className={compactControlClassName}
                  onChange={(event) => setPermanentAddress(event.target.value)}
                  error={fieldErrors.permanentAddress}
                />
                <Field
                  id="emergencyContactName"
                  name="emergencyContactName"
                  label="Emergency contact"
                  value={emergencyContactName}
                  disabled={pending}
                  className={compactControlClassName}
                  onChange={(event) =>
                    setEmergencyContactName(event.target.value)
                  }
                  error={fieldErrors.emergencyContactName}
                />
                <PhoneField
                  id="emergencyContactPhone"
                  name="emergencyContactPhone"
                  label="Emergency phone"
                  value={emergencyContactPhone}
                  disabled={pending}
                  className={compactControlClassName}
                  onChange={(event) =>
                    setEmergencyContactPhone(event.target.value)
                  }
                  error={fieldErrors.emergencyContactPhone}
                />
              </div>
            </FormSection>
          ) : null}

          <FormSection title="Aadhaar card">
            <p className="-mt-1 mb-1 text-xs text-muted-foreground">
              Optional · front &amp; back photos · last 4 digits only
            </p>
            {service ? (
              <IdentityDocumentsPanel
                embedded
                documents={docsQuery.data ?? []}
                canUpload
                loading={docsQuery.isLoading}
                unavailable={docsQuery.isError}
                onUpload={async (input) => {
                  const token = await getBrowserAccessToken();
                  if (!token) {
                    throw new ApiError(
                      "Sign in required",
                      401,
                      "UNAUTHORIZED",
                    );
                  }
                  await uploadServiceIdentityDocument(token, service.id, input);
                }}
                onChanged={async () => {
                  await queryClient.invalidateQueries({
                    queryKey: ["service-identity-documents", service.id],
                  });
                }}
              />
            ) : (
              <IdentityDocumentsPanel
                embedded
                canUpload
                stagedUploads={stagedUploads}
                onStagedUploadsChange={setStagedUploads}
              />
            )}
          </FormSection>

          <div className="flex items-center justify-end border-t border-border/50 pt-3.5">
            <Button type="submit" disabled={pending} size="sm" className="h-9 px-4">
              {pending
                ? status === "success"
                  ? "Opening…"
                  : stagedUploads.length > 0 && !service
                    ? "Saving & uploading…"
                    : "Saving…"
                : service
                  ? "Save changes"
                  : "Create provider"}
            </Button>
          </div>
        </form>
      </FormBusy>
    </div>
  );
}
