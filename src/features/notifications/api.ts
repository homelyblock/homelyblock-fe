import { apiRequest } from "@/services/api-client";
import type { PaginatedNotifications, PushConfig } from "./types";

type DataEnvelope<T> = { data: T };

export async function fetchNotifications(
  accessToken: string,
  societyId: string,
  options: { page: number; limit: number },
): Promise<PaginatedNotifications> {
  const params = new URLSearchParams({
    page: String(options.page),
    limit: String(options.limit),
  });
  const response = await apiRequest<DataEnvelope<PaginatedNotifications>>(
    `/api/v1/societies/${societyId}/notifications?${params.toString()}`,
    { accessToken },
  );
  return response.data;
}

export async function fetchUnreadCount(
  accessToken: string,
  societyId: string,
): Promise<number> {
  const response = await apiRequest<DataEnvelope<{ unread: number }>>(
    `/api/v1/societies/${societyId}/notifications/unread-count`,
    { accessToken },
  );
  return response.data.unread;
}

export async function markNotificationRead(
  accessToken: string,
  notificationId: string,
): Promise<void> {
  await apiRequest(`/api/v1/notifications/${notificationId}/read`, {
    method: "POST",
    accessToken,
    // The person is usually leaving this page at the same moment.
    keepalive: true,
  });
}

export async function markAllNotificationsRead(
  accessToken: string,
  societyId: string,
): Promise<void> {
  await apiRequest(`/api/v1/societies/${societyId}/notifications/read-all`, {
    method: "POST",
    accessToken,
  });
}

export async function fetchPushConfig(accessToken: string): Promise<PushConfig> {
  const response = await apiRequest<DataEnvelope<PushConfig>>(
    "/api/v1/push/config",
    { accessToken },
  );
  return response.data;
}

export async function savePushSubscription(
  accessToken: string,
  input: { endpoint: string; p256dh: string; auth: string; locale: string },
): Promise<void> {
  await apiRequest("/api/v1/push/subscriptions", {
    method: "POST",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function removePushSubscription(
  accessToken: string,
  endpoint: string,
): Promise<void> {
  await apiRequest("/api/v1/push/subscriptions/remove", {
    method: "POST",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint }),
  });
}
