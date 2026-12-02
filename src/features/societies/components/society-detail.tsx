"use client";

import { useQuery } from "@tanstack/react-query";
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

  const showEdit =
    canEdit &&
    ("addressLine1" in society || society.membershipRole === "SOCIETY_ADMIN");

  return (
    <div className="space-y-6">
      <div className="surface-card space-y-6 px-4 py-4 sm:px-6 sm:py-6">
        <div>
          <p className="text-sm text-muted-foreground">
            {t(`status.${society.status}`)}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {society.name}
          </h1>
          {society.membershipRole ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("work.yourMembership", {
                role: t(`status.${society.membershipRole}`),
              })}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("work.platformView")}
            </p>
          )}
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("societyForm.city")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{society.city ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("societyForm.state")}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{society.state ?? "—"}</dd>
          </div>
          {"addressLine1" in society ? (
            <>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("societyForm.address")}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {[society.addressLine1, society.addressLine2]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("societyForm.postalCode")}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {society.postalCode ?? "—"}
                </dd>
              </div>
            </>
          ) : null}
        </dl>
      </div>

      {showEdit && "addressLine1" in society ? (
        <div className="surface-card px-4 py-4 sm:px-6 sm:py-6">
          <EditSocietyForm society={society} />
        </div>
      ) : null}
    </div>
  );
}
