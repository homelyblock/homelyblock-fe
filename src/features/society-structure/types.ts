export type Building = {
  id: string;
  societyId: string;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
};

export type Unit = {
  id: string;
  societyId: string;
  buildingId: string;
  buildingName?: string | null;
  unitNumber: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
};

export type MembershipRole =
  | "SOCIETY_ADMIN"
  | "RESIDENT_USER"
  | "SECURITY_GUARD";

/**
 * Ordinary Admin ↔ Resident conversion on membership edit.
 * SECURITY_GUARD is invite-only (see AdminInvitableMembershipRole).
 */
export type AssignableMembershipRole = "SOCIETY_ADMIN" | "RESIDENT_USER";

/** Roles an authorized society admin may invite via create membership. */
export type AdminInvitableMembershipRole =
  | "SOCIETY_ADMIN"
  | "RESIDENT_USER"
  | "SECURITY_GUARD";

export type Membership = {
  id: string;
  societyId: string;
  userId: string;
  displayName: string;
  email?: string | null;
  role: MembershipRole;
  status: "INVITED" | "ACTIVE" | "SUSPENDED" | "REMOVED";
  primaryUnitId: string | null;
  invitedAt?: string | null;
  invitationExpiresAt?: string | null;
  invitationState?: "PENDING" | "EXPIRED" | "ACTIVE" | "SUSPENDED" | "REMOVED";
  createdAt: string;
  updatedAt: string;
};

export type Page<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  invitationTtlDays?: number;
};

export type ListQuery = {
  page?: number;
  limit?: number;
  q?: string;
  buildingId?: string;
  status?: string;
  role?: string;
};

export type CreateBuildingInput = {
  name: string;
  code: string;
};

export type UpdateBuildingInput = Partial<CreateBuildingInput>;

export type CreateUnitInput = {
  buildingId: string;
  unitNumber: string;
  status?: "ACTIVE" | "INACTIVE";
};

export type UpdateUnitInput = {
  unitNumber?: string;
  status?: "ACTIVE" | "INACTIVE";
};

export type CreateMembershipInput = {
  userId: string;
  role: AdminInvitableMembershipRole;
  status?: "INVITED" | "ACTIVE" | "SUSPENDED" | "REMOVED";
  primaryUnitId?: string;
};

export type UpdateMembershipInput = {
  role?: AssignableMembershipRole;
  status?: "INVITED" | "ACTIVE" | "SUSPENDED" | "REMOVED";
  primaryUnitId?: string | null;
  reissue?: boolean;
};
