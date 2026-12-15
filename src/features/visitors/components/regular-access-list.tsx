"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import {
  checkInRegularAccess,
  fetchRegularAccesses,
} from "../api";
import type { RegularVisitorAccess } from "../types";

type Props = {
  societyId: string;
  canManage: boolean;
  canGate: boolean;
};

export function RegularAccessList({ societyId, canManage, canGate }: Props) {
  const [items, setItems] = useState<RegularVisitorAccess[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    try {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      const data = await fetchRegularAccesses(token, societyId);
      setItems(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load grants");
    }
  }

  useEffect(() => {
    void load();
  }, [societyId]);

  async function onCheckIn(accessId: string) {
    setBusyId(accessId);
    try {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      const visit = await checkInRegularAccess(token, accessId);
      window.location.href = `/societies/${societyId}/visitors/${visit.id}`;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Check-in failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Regular visitors"
        description="Approved household staff access with schedules and validity. Repeated visits never create permanent access by themselves."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/societies/${societyId}/visitors`}
              className={buttonVariants({ variant: "secondary" })}
            >
              All visitors
            </Link>
            {(canManage || !canGate) && (
              <Link
                href={`/societies/${societyId}/visitors/regular/new`}
                className={buttonVariants()}
              >
                New regular access
              </Link>
            )}
          </div>
        }
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <ul className="divide-y divide-border/70 surface-card">
        {items.length === 0 ? (
          <li className="px-4 py-6 text-sm text-muted-foreground">
            No regular access grants yet.
          </li>
        ) : (
          items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <Link
                  href={`/societies/${societyId}/visitors/regular/${item.id}`}
                  className="font-medium text-foreground underline-offset-2 hover:underline"
                >
                  {item.serviceProviderName ?? "Staff"} ·{" "}
                  {item.buildingCode}-{item.unitNumber}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {item.status.replaceAll("_", " ")} · valid until{" "}
                  {new Date(item.validTo).toLocaleString()}
                </p>
              </div>
              {canGate && item.status === "APPROVED" ? (
                <Button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void onCheckIn(item.id)}
                >
                  {busyId === item.id ? "Checking in…" : "Check in"}
                </Button>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
