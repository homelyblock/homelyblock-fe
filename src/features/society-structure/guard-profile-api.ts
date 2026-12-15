import { apiRequest } from "@/services/api-client";
import type {
  IdentityDocument,
  IdentityDocumentSide,
  IdentityDocumentType,
} from "@/features/services/types";

type DataEnvelope<T> = { data: T };

export type EmploymentStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "TERMINATED";

export type VerificationStatus =
  | "UNVERIFIED"
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

export type SecurityGuardProfile = {
  id: string;
  membershipId: string;
  societyId: string;
  employeeId: string | null;
  employer: string | null;
  joiningDate: string | null;
  shiftAssignment: string | null;
  employmentStatus: EmploymentStatus;
  photoStorageKey: string | null;
  currentAddress: string | null;
  permanentAddress: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  verifiedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function fetchGuardProfile(
  accessToken: string,
  societyId: string,
  membershipId: string,
): Promise<SecurityGuardProfile> {
  const response = await apiRequest<DataEnvelope<SecurityGuardProfile>>(
    `/api/v1/societies/${societyId}/members/${membershipId}/guard-profile`,
    { accessToken },
  );
  return response.data;
}

export async function updateGuardProfile(
  accessToken: string,
  societyId: string,
  membershipId: string,
  input: Partial<{
    employeeId: string | null;
    employer: string | null;
    joiningDate: string | null;
    shiftAssignment: string | null;
    employmentStatus: EmploymentStatus;
    currentAddress: string | null;
    permanentAddress: string | null;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    verificationStatus: VerificationStatus;
  }>,
): Promise<SecurityGuardProfile> {
  const response = await apiRequest<DataEnvelope<SecurityGuardProfile>>(
    `/api/v1/societies/${societyId}/members/${membershipId}/guard-profile`,
    {
      method: "PATCH",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function fetchGuardIdentityDocuments(
  accessToken: string,
  societyId: string,
  membershipId: string,
): Promise<IdentityDocument[]> {
  const response = await apiRequest<DataEnvelope<IdentityDocument[]>>(
    `/api/v1/societies/${societyId}/members/${membershipId}/guard-profile/identity-documents`,
    { accessToken },
  );
  return response.data;
}

export async function uploadGuardIdentityDocument(
  accessToken: string,
  societyId: string,
  membershipId: string,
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
    body.append(
      "displayLastFour",
      input.displayLastFour.replace(/\D/g, "").slice(-4),
    );
  }
  if (input.documentSide) body.append("documentSide", input.documentSide);
  const response = await apiRequest<DataEnvelope<IdentityDocument>>(
    `/api/v1/societies/${societyId}/members/${membershipId}/guard-profile/identity-documents`,
    { method: "POST", accessToken, body },
  );
  return response.data;
}
