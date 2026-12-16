import { getPublicConfig } from "@/config/public-env";
import { ApiError, apiRequest, redirectIfSessionExpired } from "@/services/api-client";
import type {
  IdentityDocument,
  IdentityDocumentSide,
  IdentityDocumentType,
  PaginatedServices,
  ProviderKind,
  ServiceCategory,
  ServiceProvider,
  UnitAssociation,
  VerificationStatus,
} from "./types";

type DataEnvelope<T> = { data: T };

export async function fetchServices(
  accessToken: string,
  societyId: string,
  options?: {
    page?: number;
    limit?: number;
    category?: ServiceCategory;
    providerKind?: ProviderKind;
    verificationStatus?: VerificationStatus;
    active?: boolean;
    q?: string;
  },
): Promise<PaginatedServices> {
  const params = new URLSearchParams({
    page: String(options?.page ?? 1),
    limit: String(options?.limit ?? 50),
  });
  if (options?.category) params.set("category", options.category);
  if (options?.providerKind) params.set("providerKind", options.providerKind);
  if (options?.verificationStatus) {
    params.set("verificationStatus", options.verificationStatus);
  }
  if (options?.active !== undefined) params.set("active", String(options.active));
  if (options?.q) params.set("q", options.q);
  const response = await apiRequest<DataEnvelope<PaginatedServices>>(
    `/api/v1/societies/${societyId}/services?${params.toString()}`,
    { accessToken },
  );
  return response.data;
}

export type ServiceWriteInput = {
  name: string;
  category: ServiceCategory;
  providerKind?: ProviderKind;
  description?: string;
  contactPerson?: string;
  phone: string;
  whatsappNumber?: string;
  address?: string;
  currentAddress?: string;
  permanentAddress?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  employmentStartAt?: string;
  employmentEndAt?: string;
};

export async function createService(
  accessToken: string,
  societyId: string,
  input: ServiceWriteInput,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/societies/${societyId}/services`,
    {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function fetchService(
  accessToken: string,
  serviceId: string,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/services/${serviceId}`,
    { accessToken },
  );
  return response.data;
}

export async function updateService(
  accessToken: string,
  serviceId: string,
  input: Partial<ServiceWriteInput>,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/services/${serviceId}`,
    {
      method: "PATCH",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function deactivateService(
  accessToken: string,
  serviceId: string,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/services/${serviceId}/deactivate`,
    { method: "PATCH", accessToken },
  );
  return response.data;
}

/**
 * Soft-delete for directory UI. Backend has no hard delete; deactivate removes
 * the provider from active listings.
 */
export async function deleteService(
  accessToken: string,
  serviceId: string,
): Promise<ServiceProvider> {
  return deactivateService(accessToken, serviceId);
}

export async function activateService(
  accessToken: string,
  serviceId: string,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/services/${serviceId}/activate`,
    { method: "PATCH", accessToken },
  );
  return response.data;
}

export async function verifyService(
  accessToken: string,
  serviceId: string,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/services/${serviceId}/verify`,
    { method: "PATCH", accessToken },
  );
  return response.data;
}

export async function suspendServiceVerification(
  accessToken: string,
  serviceId: string,
): Promise<ServiceProvider> {
  const response = await apiRequest<DataEnvelope<ServiceProvider>>(
    `/api/v1/services/${serviceId}/suspend-verification`,
    { method: "PATCH", accessToken },
  );
  return response.data;
}

export async function createUnitAssociation(
  accessToken: string,
  serviceId: string,
  input: { unitId: string; employmentStartAt: string; employmentEndAt?: string },
): Promise<UnitAssociation> {
  const response = await apiRequest<DataEnvelope<UnitAssociation>>(
    `/api/v1/services/${serviceId}/unit-associations`,
    {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function decideUnitAssociation(
  accessToken: string,
  associationId: string,
  decision: "approve" | "reject" | "suspend" | "end",
): Promise<UnitAssociation> {
  const response = await apiRequest<DataEnvelope<UnitAssociation>>(
    `/api/v1/service-unit-associations/${associationId}/${decision}`,
    { method: "PATCH", accessToken },
  );
  return response.data;
}

export async function fetchServiceIdentityDocuments(
  accessToken: string,
  serviceId: string,
): Promise<IdentityDocument[]> {
  const response = await apiRequest<DataEnvelope<IdentityDocument[]>>(
    `/api/v1/services/${serviceId}/identity-documents`,
    { accessToken },
  );
  return response.data;
}

export async function uploadServiceIdentityDocument(
  accessToken: string,
  serviceId: string,
  input: {
    file: File;
    documentType: IdentityDocumentType;
    consent: boolean;
    displayLastFour?: string;
    documentSide?: IdentityDocumentSide;
  },
): Promise<IdentityDocument> {
  const body = new FormData();
  body.append("file", input.file);
  body.append("documentType", input.documentType);
  body.append("consent", input.consent ? "true" : "false");
  if (input.displayLastFour) {
    // Backend keeps last 4 only; never send intent to store full Aadhaar.
    body.append("displayLastFour", input.displayLastFour.replace(/\D/g, "").slice(-4));
  }
  if (input.documentSide) body.append("documentSide", input.documentSide);
  const response = await apiRequest<DataEnvelope<IdentityDocument>>(
    `/api/v1/services/${serviceId}/identity-documents`,
    { method: "POST", accessToken, body },
  );
  return response.data;
}

/** Authenticated download of an encrypted identity document as a Blob. */
export async function fetchIdentityDocumentBlob(
  accessToken: string,
  documentId: string,
): Promise<Blob> {
  const { apiUrl } = getPublicConfig();
  const response = await fetch(
    new URL(`/api/v1/identity-documents/${documentId}`, `${apiUrl}/`),
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok) {
    redirectIfSessionExpired(response.status);
    let message = "Unable to load identity document";
    try {
      const parsed = (await response.json()) as { message?: string };
      if (parsed.message) message = parsed.message;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, response.status);
  }
  const blob = await response.blob();
  const contentType =
    response.headers.get("content-type")?.split(";")[0]?.trim() || blob.type;
  if (contentType && contentType !== blob.type) {
    return new Blob([blob], { type: contentType });
  }
  return blob;
}
