import { cache } from "react";
import { apiRequest } from "@/services/api-client";
import type {
  ActiveTheme,
  CreateThemeInput,
  PlatformTheme,
  ThemeListResult,
  UpdateThemeInput,
} from "./types";

type DataEnvelope<T> = { data: T };

export const fetchActiveTheme = cache(async function fetchActiveTheme(): Promise<ActiveTheme> {
  const response = await apiRequest<DataEnvelope<ActiveTheme>>("/api/v1/themes/active", {
    // Public endpoint — no auth. Avoid caching stale themes across deploys in RSC.
    cache: "no-store",
  });
  return response.data;
});

export async function fetchThemes(accessToken: string): Promise<ThemeListResult> {
  const response = await apiRequest<DataEnvelope<ThemeListResult>>("/api/v1/themes", {
    accessToken,
  });
  return response.data;
}

export async function fetchTheme(
  accessToken: string,
  themeId: string,
): Promise<PlatformTheme> {
  const response = await apiRequest<DataEnvelope<PlatformTheme>>(
    `/api/v1/themes/${themeId}`,
    { accessToken },
  );
  return response.data;
}

export async function createTheme(
  accessToken: string,
  input: CreateThemeInput,
): Promise<PlatformTheme> {
  const response = await apiRequest<DataEnvelope<PlatformTheme>>("/api/v1/themes", {
    method: "POST",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateTheme(
  accessToken: string,
  themeId: string,
  input: UpdateThemeInput,
): Promise<PlatformTheme> {
  const response = await apiRequest<DataEnvelope<PlatformTheme>>(
    `/api/v1/themes/${themeId}`,
    {
      method: "PATCH",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.data;
}

export async function duplicateTheme(
  accessToken: string,
  themeId: string,
  name?: string,
): Promise<PlatformTheme> {
  const response = await apiRequest<DataEnvelope<PlatformTheme>>(
    `/api/v1/themes/${themeId}/duplicate`,
    {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(name ? { name } : {}),
    },
  );
  return response.data;
}

export async function applyTheme(
  accessToken: string,
  themeId: string,
): Promise<PlatformTheme> {
  const response = await apiRequest<DataEnvelope<PlatformTheme>>(
    `/api/v1/themes/${themeId}/apply`,
    {
      method: "POST",
      accessToken,
    },
  );
  return response.data;
}

export async function deleteTheme(
  accessToken: string,
  themeId: string,
): Promise<{ id: string }> {
  const response = await apiRequest<DataEnvelope<{ id: string }>>(
    `/api/v1/themes/${themeId}`,
    {
      method: "DELETE",
      accessToken,
    },
  );
  return response.data;
}
