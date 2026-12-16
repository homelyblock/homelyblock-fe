"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/ui/badge";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { secondaryActionClassName } from "@/components/ui/control";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { ApiError } from "@/services/api-client";
import { fetchBuilding, fetchUnit } from "../api";

type UnitDetailViewProps = {
  societyId: string;
  unitId: string;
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

export function UnitDetailView({
  societyId,
  unitId,
  canManage,
}: UnitDetailViewProps) {
  const { t, intl } = useI18n();

  const query = useQuery({
    queryKey: ["unit", societyId, unitId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchUnit(token, societyId, unitId);
    },
  });

  const buildingQuery = useQuery({
    queryKey: ["building", societyId, query.data?.buildingId],
    enabled: Boolean(query.data?.buildingId),
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchBuilding(token, societyId, query.data!.buildingId);
    },
  });

  if (query.isLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {t("directory.loadingUnits")}
      </p>
    );
  }

  if (query.isError || !query.data) {
    return (
      <p role="alert" className="inline-alert">
        {query.error instanceof ApiError
          ? query.error.message
          : t("directory.unitsFailed")}
      </p>
    );
  }

  const unit = query.data;
  const building = buildingQuery.data;

  return (
    <div className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5">
      <div className="detail-toolbar flex flex-wrap items-start justify-between gap-3">
        <EntityIdentity
          title={`${t("forms.unitNumber")} ${unit.unitNumber}`}
          subtitle={
            building
              ? `${building.name} (${building.code})`
              : t("nav.buildings")
          }
        />
        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/societies/${societyId}/members/new?unitId=${unit.id}`}
              className={secondaryActionClassName}
            >
              {t("structure.inviteToFlat")}
            </Link>
            <Link
              href={`/societies/${societyId}/units/${unit.id}/edit`}
              className={secondaryActionClassName}
            >
              {t("common.edit")}
            </Link>
          </div>
        ) : null}
      </div>

      <dl className="space-y-3 text-sm">
        <DetailRow label={t("forms.unitNumber")}>{unit.unitNumber}</DetailRow>
        <DetailRow label={t("directory.status")}>
          <StatusBadge value={unit.status} />
        </DetailRow>
        <DetailRow label={t("nav.buildings")}>
          {building ? (
            <Link
              href={`/societies/${societyId}/buildings/${building.id}`}
              className="text-primary underline-offset-2 hover:underline"
            >
              {building.name} ({building.code})
            </Link>
          ) : (
            "—"
          )}
        </DetailRow>
        <DetailRow label={t("structure.created")}>
          {formatDateTime(unit.createdAt, intl)}
        </DetailRow>
      </dl>
    </div>
  );
}