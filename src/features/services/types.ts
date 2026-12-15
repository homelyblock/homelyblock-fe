export type ServiceCategory =
  | "PLUMBING"
  | "ELECTRICAL"
  | "CARPENTRY"
  | "HOUSEKEEPING"
  | "PEST_CONTROL"
  | "INTERNET_CABLE"
  | "APPLIANCE_REPAIR"
  | "OTHER"
  | "COOK"
  | "MAID"
  | "DRIVER"
  | "MILK_DELIVERY"
  | "NEWSPAPER"
  | "OTHER_DOMESTIC";

export type ProviderKind = "VENDOR" | "HOUSEHOLD_STAFF";

export type VerificationStatus =
  | "UNVERIFIED"
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

export type AssociationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED"
  | "ENDED";

export type IdentityDocumentType =
  | "PAN"
  | "DRIVING_LICENSE"
  | "VOTER_ID"
  | "PASSPORT"
  | "OTHER"
  | "AADHAAR";

export type IdentityDocumentSide = "SINGLE" | "FRONT" | "BACK";

export type UnitAssociation = {
  id: string;
  serviceProviderId: string;
  societyId: string;
  buildingId: string;
  unitId: string;
  unitNumber?: string;
  buildingCode?: string;
  employmentStartAt: string;
  employmentEndAt: string | null;
  status: AssociationStatus;
  approvedByUserId: string | null;
  approvedAt: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
};

export type IdentityDocument = {
  id: string;
  ownerType: string;
  ownerId: string;
  societyId: string;
  documentType: IdentityDocumentType;
  documentSide?: IdentityDocumentSide;
  consentGivenAt: string;
  /** Last 4 only — never a full Aadhaar number. */
  displayLastFour: string | null;
  contentType: string;
  sizeBytes: number;
  originalFilename: string;
  uploadedByUserId: string;
  createdAt: string;
};

export type ServiceProvider = {
  id: string;
  societyId: string;
  name: string;
  category: ServiceCategory;
  providerKind: ProviderKind;
  description: string | null;
  contactPerson: string | null;
  phone: string;
  whatsappNumber: string | null;
  address: string | null;
  photoStorageKey: string | null;
  currentAddress: string | null;
  permanentAddress: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  verifiedByUserId: string | null;
  employmentStartAt: string | null;
  employmentEndAt: string | null;
  isActive: boolean;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  unitAssociations?: UnitAssociation[];
};

export type PaginatedServices = {
  items: ServiceProvider[];
  page: number;
  limit: number;
  total: number;
};

export const VENDOR_CATEGORIES: ServiceCategory[] = [
  "PLUMBING",
  "ELECTRICAL",
  "CARPENTRY",
  "HOUSEKEEPING",
  "PEST_CONTROL",
  "INTERNET_CABLE",
  "APPLIANCE_REPAIR",
  "OTHER",
];

export const DOMESTIC_CATEGORIES: ServiceCategory[] = [
  "COOK",
  "MAID",
  "DRIVER",
  "MILK_DELIVERY",
  "NEWSPAPER",
  "OTHER_DOMESTIC",
  "HOUSEKEEPING",
];

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  ...VENDOR_CATEGORIES,
  ...DOMESTIC_CATEGORIES.filter((c) => !VENDOR_CATEGORIES.includes(c)),
];

export const IDENTITY_DOCUMENT_TYPES: IdentityDocumentType[] = [
  "PAN",
  "DRIVING_LICENSE",
  "VOTER_ID",
  "PASSPORT",
  "OTHER",
  "AADHAAR",
];
