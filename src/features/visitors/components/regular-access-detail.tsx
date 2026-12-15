"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import {
  approveRegularAccess,
  checkInRegularAccess,
  fetchRegularAccess,
  rejectRegularAccess,
  revokeRegularAccess,
  suspendRegularAccess,
} from "../api";
import type { RegularVisitorAccess } from "../types";

type Props = {
  societyId: string;
  accessId: string;
  canManage: boolean;
  canGate: boolean;
  residentUnitId: string | null;
};

export function RegularAccessDetail({
  societyId,
  accessId,
  canManage,
  canGate,
  residentUnitId,
}: Props) {
  const [item, setItem] = useState<RegularVisitorAccess | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function load() {
    try {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      setItem(await fetchRegularAccess(token, accessId));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load access");
    }
  }

  useEffect(() => {
    void load();
  }, [accessId]);

  const canDecide =
    item &&
    (canManage || (residentUnitId !== null && residentUnitId === item.unitId));

  async function run(
    action: () => Promise<unknown>,
    redirectVisitId?: boolean,
  ) {
    setPending(true);
    try {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      const result = await action();
      if (redirectVisitId && result && typeof result === "object" && "id" in result) {
        window.location.href = `/societies/${societyId}/visitors/${(result as { id: string }).id}`;
        return;
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed");
    } finally {
      setPending(false);
    }
  }

  if (!item && !error) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }
  if (!item) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={item.serviceProviderName ?? "Regular access"}
        description={`${item.buildingCode}-${item.unitNumber} · ${item.status.replaceAll("_", " ")}`}
        actions={
          <Link
            href={`/societies/${societyId}/visitors/regular`}
            className={buttonVariants({ variant: "secondary" })}
          >
            Back
          </Link>
        }
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="surface-card space-y-3 px-4 py-4 text-sm">
        <p>
          <span className="text-muted-foreground">Phone:</span>{" "}
          {item.serviceProviderPhone}
        </p>
        <p>
          <span className="text-muted-foreground">Valid:</span>{" "}
          {new Date(item.validFrom).toLocaleString()} →{" "}
          {new Date(item.validTo).toLocaleString()}
        </p>
        <p>
          <span className="text-muted-foreground">Purpose:</span>{" "}
          {item.purpose ?? "—"}
        </p>
        <div>
          <p className="text-muted-foreground">Schedule</p>
          <ul className="mt-1 space-y-1">
            {item.schedule.map((window, index) => (
              <li key={index}>
                Days {window.daysOfWeek.join(", ")} · {window.startTime}–
                {window.endTime}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {canDecide && item.status === "PENDING" ? (
          <>
            <Button
              type="button"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  const token = await getBrowserAccessToken();
                  return approveRegularAccess(token!, accessId);
                })
              }
            >
              Approve
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  const token = await getBrowserAccessToken();
                  return rejectRegularAccess(token!, accessId);
                })
              }
            >
              Reject
            </Button>
          </>
        ) : null}
        {canDecide && item.status === "APPROVED" ? (
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  const token = await getBrowserAccessToken();
                  return suspendRegularAccess(token!, accessId);
                })
              }
            >
              Suspend
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  const token = await getBrowserAccessToken();
                  return revokeRegularAccess(token!, accessId);
                })
              }
            >
              Revoke
            </Button>
          </>
        ) : null}
        {canGate && item.status === "APPROVED" ? (
          <Button
            type="button"
            disabled={pending}
            onClick={() =>
              void run(async () => {
                const token = await getBrowserAccessToken();
                return checkInRegularAccess(token!, accessId);
              }, true)
            }
          >
            Check in
          </Button>
        ) : null}
      </div>
    </div>
  );
}
