"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { formatIndianPhone } from "@/lib/indian-phone";
import { ApiError } from "@/services/api-client";
import { WrongSocietyNotice, wrongSocietyHref } from "@/features/shell/wrong-society";
import {
  approveVisitor,
  cancelVisitor,
  checkInVisitor,
  checkOutVisitor,
  fetchVisitor,
  rejectVisitor,
} from "../api";
import { visitorActionVisibility } from "../visitor-actions";

type VisitorDetailProps = {
  societyId: string;
  visitorId: string;
  canManage: boolean;
  /** Gate check-in/out / cancel. Defaults to canManage. */
  canGate?: boolean;
  currentUserId: string;
  residentUnitId?: string | null;
};

export function VisitorDetailView({
  societyId,
  visitorId,
  canManage,
  canGate = canManage,
  currentUserId,
  residentUnitId = null,
}: VisitorDetailProps) {
  const gateOps = canGate || canManage;
  const { t, intl } = useI18n();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    successMessage: string;
    action: () => Promise<unknown>;
    tone: "default" | "danger";
  } | null>(null);

  const query = useQuery({
    queryKey: ["visitor", visitorId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchVisitor(token, visitorId);
    },
  });

  function runAction(
    action: () => Promise<unknown>,
    successMessage: string,
    confirmMessage?: string,
    tone: "default" | "danger" = "danger",
  ) {
    if (confirmMessage) {
      setPendingConfirm({ title: confirmMessage, successMessage, action, tone });
      return;
    }
    execute(action, successMessage);
  }

  function execute(action: () => Promise<unknown>, successMessage: string) {
    guard(async () => {
      try {
        await action();
        setStatus("success");
        setMessage(successMessage);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["visitor", visitorId] }),
          queryClient.invalidateQueries({ queryKey: ["visitors", societyId] }),
        ]);
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : t("detail.visitorActionFailed"),
        );
      }
    });
  }

  if (query.isLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {t("detail.loadingVisitor")}
      </p>
    );
  }

  if (query.isError) {
    return (
      <p
        role="alert"
        className="inline-alert"
      >
        {query.error instanceof ApiError
          ? query.error.message
          : t("detail.visitorFailed")}
      </p>
    );
  }

  const visitor = query.data;
  if (!visitor) return null;
  if (visitor.societyId !== societyId) {
    return (
      <WrongSocietyNotice
        href={wrongSocietyHref(visitor.societyId, `/visitors/${visitor.id}`)}
      />
    );
  }

  const actions = visitorActionVisibility({
    status: visitor.status,
    entryType: visitor.entryType,
    gateOps,
    canManage,
    residentUnitId,
    unitId: visitor.unitId,
    currentUserId,
    createdByUserId: visitor.createdByUserId,
  });
  const canDecide = actions.approveReject;
  const canCancel = actions.cancel;

  return (
    <div className="page-shell">
      <div className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        <EntityIdentity
          title={visitor.visitorName}
          subtitle={visitor.purpose}
          meta={
            <>
              <StatusBadge value={visitor.visitorClass ?? "IRREGULAR"} />
              <StatusBadge value={visitor.entryType} />
              <StatusBadge value={visitor.status} />
            </>
          }
          showAvatar
        />

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("detail.phone")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{formatIndianPhone(visitor.visitorPhone)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("work.unit")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {visitor.buildingCode ? `${visitor.buildingCode} · ` : ""}
              {visitor.unitNumber ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("detail.expected")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {formatDateTime(visitor.expectedAt, intl)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("detail.vehicle")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {visitor.vehicleNumber ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("detail.checkedInAt")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {formatDateTime(visitor.checkedInAt, intl)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("detail.checkedOutAt")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {formatDateTime(visitor.checkedOutAt, intl)}
            </dd>
          </div>
        </dl>

        {visitor.notes ? (
          <p className="text-sm text-foreground whitespace-pre-wrap">
            {visitor.notes}
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <AuthStatus status={status} message={message} />
        <div className="detail-toolbar">
          {canDecide ? (
            <>
              <Button
                type="button"
                disabled={pending}
                onClick={() =>
                  runAction(
                    async () => {
                      const token = await getBrowserAccessToken();
                      if (!token) {
                        throw new ApiError(
                          "Sign in required",
                          401,
                          "UNAUTHORIZED",
                        );
                      }
                      await approveVisitor(token, visitor.id);
                    },
                    t("detail.approved"),
                    t("detail.approveAsk"),
                    "default",
                  )
                }
              >
                {t("detail.approve")}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  runAction(
                    async () => {
                      const token = await getBrowserAccessToken();
                      if (!token) {
                        throw new ApiError(
                          "Sign in required",
                          401,
                          "UNAUTHORIZED",
                        );
                      }
                      await rejectVisitor(token, visitor.id);
                    },
                    t("detail.rejected"),
                    t("detail.rejectAsk"),
                  )
                }
              >
                {t("detail.reject")}
              </Button>
            </>
          ) : null}

          {actions.checkIn ? (
            <Button
              type="button"
              disabled={pending}
              onClick={() =>
                runAction(async () => {
                  const token = await getBrowserAccessToken();
                  if (!token) {
                    throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
                  }
                  await checkInVisitor(token, visitor.id);
                }, t("detail.checkedIn"))
              }
            >
              {t("detail.checkIn")}
            </Button>
          ) : null}

          {actions.checkOut ? (
            <Button
              type="button"
              disabled={pending}
              onClick={() =>
                runAction(async () => {
                  const token = await getBrowserAccessToken();
                  if (!token) {
                    throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
                  }
                  await checkOutVisitor(token, visitor.id);
                }, t("detail.checkedOut"))
              }
            >
              {t("detail.checkOut")}
            </Button>
          ) : null}

          {canCancel ? (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() =>
                runAction(
                  async () => {
                    const token = await getBrowserAccessToken();
                    if (!token) {
                      throw new ApiError(
                        "Sign in required",
                        401,
                        "UNAUTHORIZED",
                      );
                    }
                    await cancelVisitor(token, visitor.id);
                  },
                  t("detail.cancelled"),
                  t("detail.cancelAsk"),
                )
              }
            >
              {t("detail.cancelVisitor")}
            </Button>
          ) : null}
        </div>
      </div>
      <ConfirmDialog
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? t("common.confirm")}
        confirmLabel={t("common.confirm")}
        tone={pendingConfirm?.tone ?? "default"}
        pending={pending}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const current = pendingConfirm;
          setPendingConfirm(null);
          if (!current) return;
          execute(current.action, current.successMessage);
        }}
      />
    </div>
  );
}
