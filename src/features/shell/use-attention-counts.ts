"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchAttention } from "@/features/dashboard/api";
import type { AttentionCounts } from "@/features/dashboard/types";
import { ApiError } from "@/services/api-client";

const ATTENTION_STALE_MS = 30_000;

/**
 * Single attention subscription for sidebar, bottom tabs, and dashboard.
 * Shared query key + staleTime avoids duplicate refetches across the shell.
 */
export function useAttentionQuery(societyId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    function refresh() {
      void queryClient.invalidateQueries({ queryKey: ["attention", societyId] });
    }
    window.addEventListener("hb-attention-refresh", refresh);
    return () => window.removeEventListener("hb-attention-refresh", refresh);
  }, [queryClient, societyId]);

  return useQuery({
    queryKey: ["attention", societyId],
    staleTime: ATTENTION_STALE_MS,
    refetchInterval: ATTENTION_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchAttention(token, societyId);
    },
  });
}

export function useAttentionCounts(
  societyId: string,
): AttentionCounts | undefined {
  return useAttentionQuery(societyId).data?.counts;
}
