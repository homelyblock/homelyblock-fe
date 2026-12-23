"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/services/api-client";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { fetchSociety } from "../api";
import { EditSocietyForm } from "./edit-society-form";

type SocietyDetailViewProps = {
  societyId: string;
  canEdit: boolean;
};

export function SocietyDetailView({
  societyId,
  canEdit,
}: SocietyDetailViewProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const query = useQuery({
    queryKey: ["society", societyId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return fetchSociety(token, societyId);
    },
  });

  if (query.isLoading) {
    return (
      <p className="text-sm font-medium text-foreground" role="status">
        {t("work.loadingSociety")}
      </p>
    );
  }

  if (query.isError) {
    const message =
      query.error instanceof ApiError
        ? query.error.message
        : t("work.societyLoadFailed");
    return (
      <p role="alert" className="inline-alert">
        {message}
      </p>
    );
  }

  const society = query.data;
  if (!society) {
    return null;
  }

  // The API sends the full address only to people who may edit it.
  const hasAddress = "addressLine1" in society;

  if (editing && hasAddress) {
    return (
      <div className="surface-card px-4 py-4 sm:px-6 sm:py-6">
        <EditSocietyForm
          society={society}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            setSaved(true);
          }}
        />
      </div>
    );
  }

  return (
    <section className="surface-card px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold tracking-tight text-foreground">
            {society.name}
          </h2>
          <div className="mt-1.5">
            <Badge tone={society.status === "ACTIVE" ? "success" : "neutral"}>
              {t(`status.${society.status}`)}
            </Badge>
          </div>
        </div>
        {canEdit && hasAddress ? (
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            onClick={() => {
              setSaved(false);
              setEditing(true);
            }}
          >
            <Pencil aria-hidden className="size-4" />
            {t("common.edit")}
          </Button>
        ) : null}
      </div>

      {saved ? (
        <p role="status" className="mt-3 text-sm font-medium text-primary">
          {t("societyForm.updated")}
        </p>
      ) : null}

      <dl className="mt-4 divide-y divide-border/60 border-t border-border/60">
        {hasAddress ? (
          <>
            <DetailRow label={t("societyForm.address1")}>
              {society.addressLine1}
            </DetailRow>
            <DetailRow label={t("societyForm.address2")}>
              {society.addressLine2}
            </DetailRow>
          </>
        ) : null}
        <DetailRow label={t("societyForm.city")}>{society.city}</DetailRow>
        <DetailRow label={t("societyForm.state")}>{society.state}</DetailRow>
        {hasAddress ? (
          <DetailRow label={t("societyForm.postalCode")}>
            {society.postalCode}
          </DetailRow>
        ) : null}
      </dl>
    </section>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3 last:pb-0 sm:justify-start">
      <dt className="shrink-0 text-sm text-muted-foreground sm:w-40">{label}</dt>
      <dd className="min-w-0 break-words text-right text-sm font-medium text-foreground sm:text-left">
        {children || "—"}
      </dd>
    </div>
  );
}
