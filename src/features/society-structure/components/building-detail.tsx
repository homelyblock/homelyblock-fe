"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { secondaryActionClassName } from "@/components/ui/control";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { ApiError } from "@/services/api-client";
import { fetchBuilding } from "../api";

type BuildingDetailViewProps = {
  societyId: string;
  buildingId: string;
  canManage: boolean;
};

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-3">
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="min-w-0 text-muted-foreground break-words">{children}</dd>
    </div>
  );
}

export function BuildingDetailView({
  societyId,
  buildingId,
  canManage,
}: BuildingDetailViewProps) {
  const { t, intl } = useI18n();

  const query = useQuery({
    queryKey: ["building", societyId, buildingId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchBuilding(token, societyId, buildingId);
    },
  });

  if (query.isLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {t("buildings.loading")}
      </p>
    );
  }

  if (query.isError || !query.data) {
    return (
      <p role="alert" className="inline-alert">
        {query.error instanceof ApiError
          ? query.error.message
          : t("buildings.loadError")}
      </p>
    );
  }

  const building = query.data;
  const flatsHref = `/societies/${societyId}/units?buildingId=${building.id}`;

  return (
    <div className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5">
      <div className="detail-toolbar flex flex-wrap items-start justify-between gap-3">
        <EntityIdentity
          title={building.name}
          subtitle={t("forms.codeValue", { code: building.code })}
        />
        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={flatsHref}
              className={secondaryActionClassName}
            >
              {t("structure.viewFlats")}
            </Link>
            <Link
              href={`/societies/${societyId}/units/new?buildingId=${building.id}`}
              className={secondaryActionClassName}
            >
              {t("structure.addFlatInBuilding")}
            </Link>
            <Link
              href={`/societies/${societyId}/buildings/${building.id}/edit`}
              className={secondaryActionClassName}
            >
              {t("common.edit")}
            </Link>
          </div>
        ) : null}
      </div>

      <dl className="space-y-3 text-sm">
        <DetailRow label={t("forms.name")}>{building.name}</DetailRow>
        <DetailRow label={t("forms.code")}>{building.code}</DetailRow>
        <DetailRow label={t("structure.created")}>
          {formatDateTime(building.createdAt, intl)}
        </DetailRow>
      </dl>
    </div>
  );
}