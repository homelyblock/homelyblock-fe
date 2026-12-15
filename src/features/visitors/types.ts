export type VisitorStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "EXPIRED";

export type VisitorEntryType = "EXPECTED" | "WALK_IN";

export type VisitorClass = "REGULAR" | "IRREGULAR";

export type RegularAccessStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED"
  | "EXPIRED"
  | "REVOKED";

export type ScheduleWindow = {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
};

export type Visitor = {
  id: string;
  societyId: string;
  buildingId: string;
  unitId: string;
  unitNumber?: string;
  buildingCode?: string;
  visitorName: string;
  visitorPhone: string;
  purpose: string;
  expectedAt: string;
  vehicleNumber: string | null;
  notes: string | null;
  entryType: VisitorEntryType;
  visitorClass: VisitorClass;
  regularAccessId: string | null;
  status: VisitorStatus;
  createdByUserId: string;
  decisionByUserId: string | null;
  decisionAt: string | null;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RegularVisitorAccess = {
  id: string;
  serviceProviderId: string;
  serviceProviderName?: string;
  serviceProviderPhone?: string;
  societyId: string;
  buildingId: string;
  unitId: string;
  unitNumber?: string;
  buildingCode?: string;
  validFrom: string;
  validTo: string;
  status: RegularAccessStatus;
  schedule: ScheduleWindow[];
  purpose: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedVisitors = {
  items: Visitor[];
  page: number;
  limit: number;
  total: number;
};

export type PaginatedRegularAccess = {
  items: RegularVisitorAccess[];
  page: number;
  limit: number;
  total: number;
};

export type CreateExpectedVisitorInput = {
  visitorName: string;
  visitorPhone: string;
  purpose: string;
  expectedAt: string;
  vehicleNumber?: string;
  notes?: string;
};

export type CreateWalkInVisitorInput = {
  unitId: string;
  visitorName: string;
  visitorPhone: string;
  purpose: string;
  expectedAt?: string;
  vehicleNumber?: string;
  notes?: string;
};

export type CreateRegularAccessInput = {
  serviceProviderId: string;
  unitId: string;
  validFrom: string;
  validTo: string;
  schedule: ScheduleWindow[];
  purpose?: string;
};
