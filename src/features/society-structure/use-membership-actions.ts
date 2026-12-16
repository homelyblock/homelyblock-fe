"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { ApiError } from "@/services/api-client";
import { updateMembership } from "./api";
import type { Membership } from "./types";

export type MembershipStatusUpdate = {
  role?: "SOCIETY_ADMIN" | "RESIDENT_USER";
  status: "SUSPENDED";
  primaryUnitId?: string | null;
};

type UseMembershipActionsOptions = {
  societyId: string;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
};

export function useMembershipActions({
  societyId,
  onSuccess,
  onError,
}: UseMembershipActionsOptions) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [suspendTarget, setSuspendTarget] = useState<Membership | null>(null);
  const [suspendUpdate, setSuspendUpdate] =
    useState<MembershipStatusUpdate | null>(null);
  const [suspendError, setSuspendError] = useState<string | undefined>();
  const suspendLock = useRef(false);

  async function invalidate() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["members", societyId] }),
      queryClient.invalidateQueries({ queryKey: ["membership", societyId] }),
    ]);
  }

  function confirmSuspend() {
    const member = suspendTarget;
    if (!member || pending || suspendLock.current) return;
    suspendLock.current = true;
    setSuspendError(undefined);
    const started = guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await updateMembership(
          token,
          member.id,
          suspendUpdate ?? { status: "SUSPENDED" },
        );
        setSuspendTarget(null);
        setSuspendUpdate(null);
        onSuccess?.(t("directory.suspended", { name: member.displayName }));
        await invalidate();
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : t("directory.suspendFailed");
        setSuspendError(message);
        onError?.(message);
      } finally {
        suspendLock.current = false;
      }
    });
    if (!started) suspendLock.current = false;
  }

  function changeStatus(memberId: string, status: "ACTIVE") {
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        }
        await updateMembership(token, memberId, { status });
        onSuccess?.(t("directory.activated"));
        await invalidate();
      } catch (error) {
        onError?.(
          error instanceof ApiError
            ? error.message
            : t("directory.updateFailed"),
        );
      }
    });
  }

  function reissue(memberId: string) {
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
        }
        await updateMembership(token, memberId, { reissue: true });
        onSuccess?.(t("directory.reissued"));
        await invalidate();
      } catch (error) {
        onError?.(
          error instanceof ApiError ? error.message : t("directory.updateFailed"),
        );
      }
    });
  }

  function revoke(memberId: string) {
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) {
          throw new ApiError(t("common.signInRequired"), 401, "UNAUTHORIZED");
        }
        await updateMembership(token, memberId, { status: "REMOVED" });
        onSuccess?.(t("directory.revoked"));
        await invalidate();
      } catch (error) {
        onError?.(
          error instanceof ApiError ? error.message : t("directory.updateFailed"),
        );
      }
    });
  }

  function requestSuspend(
    member: Membership,
    update?: MembershipStatusUpdate,
  ) {
    setSuspendError(undefined);
    setSuspendUpdate(update ?? null);
    setSuspendTarget(member);
  }

  function cancelSuspend() {
    if (pending) return;
    setSuspendTarget(null);
    setSuspendUpdate(null);
    setSuspendError(undefined);
  }

  return {
    pending,
    suspendTarget,
    suspendError,
    confirmSuspend,
    cancelSuspend,
    changeStatus,
    reissue,
    revoke,
    requestSuspend,
  };
}