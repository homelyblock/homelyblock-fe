import { apiRequest } from "@/services/api-client";
import type {
  CreateExpectedVisitorInput,
  CreateRegularAccessInput,
  CreateWalkInVisitorInput,
  PaginatedRegularAccess,
  PaginatedVisitors,
  RegularAccessStatus,
  RegularVisitorAccess,
  Visitor,
  VisitorStatus,
} from "./types";

type DataEnvelope<T> = { data: T };

export async function fetchVisitors(
  accessToken: string,
  societyId: string,
  options?: {
    page?: number;
    limit?: number;
    status?: VisitorStatus;
    unitId?: string;
    from?: string;
    to?: string;
  },
): Promise<PaginatedVisitors> {
  const params = new URLSearchParams({
    page: String(options?.page ?? 1),
    limit: String(options?.limit ?? 20),
  });
  if (options?.status) params.set("status", options.status);
  if (options?.unitId) params.set("unitId", options.unitId);
  if (options?.from) params.set("from", options.from);
  if (options?.to) params.set("to", options.to);

  const response = await apiRequest<DataEnvelope<PaginatedVisitors>>(
    `/api/v1/societies/${societyId}/visitors?${params.toString()}`,
    { accessToken },
  );
  return response.data;
}

export async function createExpectedVisitor(
  accessToken: string,
  societyId: string,
  input: CreateExpectedVisitorInput,
): Promise<Visitor> {
  const response = await apiRequest<DataEnvelope<Visitor>>(
    `/api/v1/societies/${societyId}/visitors/expected`,
    {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function createWalkInVisitor(
  accessToken: string,
  societyId: string,
  input: CreateWalkInVisitorInput,
): Promise<Visitor> {
  const response = await apiRequest<DataEnvelope<Visitor>>(
    `/api/v1/societies/${societyId}/visitors/walk-ins`,
    {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function fetchVisitor(
  accessToken: string,
  visitorId: string,
): Promise<Visitor> {
  const response = await apiRequest<DataEnvelope<Visitor>>(
    `/api/v1/visitors/${visitorId}`,
    { accessToken },
  );
  return response.data;
}

async function postVisitorAction(
  accessToken: string,
  visitorId: string,
  action: "approve" | "reject" | "cancel" | "check-in" | "check-out",
): Promise<Visitor> {
  const response = await apiRequest<DataEnvelope<Visitor>>(
    `/api/v1/visitors/${visitorId}/${action}`,
    { method: "POST", accessToken },
  );
  return response.data;
}

export const approveVisitor = (token: string, id: string) =>
  postVisitorAction(token, id, "approve");
export const rejectVisitor = (token: string, id: string) =>
  postVisitorAction(token, id, "reject");
export const cancelVisitor = (token: string, id: string) =>
  postVisitorAction(token, id, "cancel");
export const checkInVisitor = (token: string, id: string) =>
  postVisitorAction(token, id, "check-in");
export const checkOutVisitor = (token: string, id: string) =>
  postVisitorAction(token, id, "check-out");

export async function fetchRegularAccesses(
  accessToken: string,
  societyId: string,
  options?: {
    page?: number;
    limit?: number;
    status?: RegularAccessStatus;
    unitId?: string;
  },
): Promise<PaginatedRegularAccess> {
  const params = new URLSearchParams({
    page: String(options?.page ?? 1),
    limit: String(options?.limit ?? 50),
  });
  if (options?.status) params.set("status", options.status);
  if (options?.unitId) params.set("unitId", options.unitId);
  const response = await apiRequest<DataEnvelope<PaginatedRegularAccess>>(
    `/api/v1/societies/${societyId}/regular-visitor-accesses?${params.toString()}`,
    { accessToken },
  );
  return response.data;
}

export async function createRegularAccess(
  accessToken: string,
  societyId: string,
  input: CreateRegularAccessInput,
): Promise<RegularVisitorAccess> {
  const response = await apiRequest<DataEnvelope<RegularVisitorAccess>>(
    `/api/v1/societies/${societyId}/regular-visitor-accesses`,
    {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function fetchRegularAccess(
  accessToken: string,
  accessId: string,
): Promise<RegularVisitorAccess> {
  const response = await apiRequest<DataEnvelope<RegularVisitorAccess>>(
    `/api/v1/regular-visitor-accesses/${accessId}`,
    { accessToken },
  );
  return response.data;
}

async function postRegularAccessAction(
  accessToken: string,
  accessId: string,
  action: "approve" | "reject" | "suspend" | "revoke" | "check-in",
): Promise<RegularVisitorAccess | Visitor> {
  const response = await apiRequest<
    DataEnvelope<RegularVisitorAccess | Visitor>
  >(`/api/v1/regular-visitor-accesses/${accessId}/${action}`, {
    method: "POST",
    accessToken,
  });
  return response.data;
}

export const approveRegularAccess = (token: string, id: string) =>
  postRegularAccessAction(token, id, "approve") as Promise<RegularVisitorAccess>;
export const rejectRegularAccess = (token: string, id: string) =>
  postRegularAccessAction(token, id, "reject") as Promise<RegularVisitorAccess>;
export const suspendRegularAccess = (token: string, id: string) =>
  postRegularAccessAction(token, id, "suspend") as Promise<RegularVisitorAccess>;
export const revokeRegularAccess = (token: string, id: string) =>
  postRegularAccessAction(token, id, "revoke") as Promise<RegularVisitorAccess>;
export const checkInRegularAccess = (token: string, id: string) =>
  postRegularAccessAction(token, id, "check-in") as Promise<Visitor>;
