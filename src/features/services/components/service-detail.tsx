"use client";

import { useSubmitGuard } from "@/lib/use-submit-guard";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { secondaryActionClassName } from "@/components/ui/control";
import { EntityIdentity } from "@/components/ui/entity-identity";
import { StatusBadge } from "@/components/ui/badge";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { useI18n } from "@/i18n/provider";
import { formatDateTime } from "@/lib/format-date";
import { ApiError } from "@/services/api-client";
import {
  activateService,
  deactivateService,
  fetchService,
  fetchServiceIdentityDocuments,
  suspendServiceVerification,
  uploadServiceIdentityDocument,
  verifyService,
} from "../api";
import { IdentityDocumentsPanel } from "./identity-documents-panel";
import { formatIndianPhone } from "@/lib/indian-phone";
import { telHref, whatsappHref } from "../links";
import { WrongSocietyNotice, wrongSocietyHref } from "@/features/shell/wrong-society";
type ServiceDetailViewProps = {
  societyId: string;
  serviceId: string;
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

function formatOptionalInstant(
  value: string | null | undefined,
  locale: string,
) {
  if (!value) return null;
  return formatDateTime(value, locale);
}

export function ServiceDetailView({
  societyId,
  serviceId,
  canManage,
}: ServiceDetailViewProps) {
  const { t, intl } = useI18n();
  const queryClient = useQueryClient();
  const { pending, guard } = useSubmitGuard();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  const query = useQuery({
    queryKey: ["service", serviceId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchService(token, serviceId);
    },
  });

  const docsQuery = useQuery({
    queryKey: ["service-identity-documents", serviceId],
    enabled: Boolean(query.data),
    retry: false,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchServiceIdentityDocuments(token, serviceId);
    },
  });

  function refresh() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: ["service", serviceId] }),
      queryClient.invalidateQueries({ queryKey: ["services", societyId] }),
      queryClient.invalidateQueries({
        queryKey: ["service-identity-documents", serviceId],
      }),
    ]);
  }

  if (query.isLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        Loading provider…
      </p>
    );
  }
  if (query.isError || !query.data) {
    return (
      <p role="alert" className="inline-alert">
        {query.error instanceof ApiError
          ? query.error.message
          : "Unable to load provider."}
      </p>
    );
  }

  const provider = query.data;
  if (provider.societyId !== societyId) {
    return (
      <WrongSocietyNotice
        href={wrongSocietyHref(provider.societyId, `/services/${provider.id}`)}
      />
    );
  }
  const whatsapp = provider.whatsappNumber
    ? whatsappHref(provider.whatsappNumber)
    : null;

  const manageActions = canManage ? (
    <div className="detail-toolbar">
      <Link
        href={`/societies/${societyId}/services/${serviceId}/edit`}
        className={secondaryActionClassName}
      >
        {t("common.edit")}
      </Link>
      {provider.verificationStatus !== "VERIFIED" ? (
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => {
            guard(async () => {
              try {
                const token = await getBrowserAccessToken();
                if (!token) {
                  throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
                }
                await verifyService(token, serviceId);
                setStatus("success");
                setMessage("Provider verified.");
                await refresh();
              } catch (error) {
                setStatus("error");
                setMessage(
                  error instanceof ApiError
                    ? error.message
                    : "Unable to verify provider.",
                );
              }
            });
          }}
        >
          Verify
        </Button>
      ) : (
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => {
            guard(async () => {
              try {
                const token = await getBrowserAccessToken();
                if (!token) {
                  throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
                }
                await suspendServiceVerification(token, serviceId);
                setStatus("success");
                setMessage("Verification suspended.");
                await refresh();
              } catch (error) {
                setStatus("error");
                setMessage(
                  error instanceof ApiError
                    ? error.message
                    : "Unable to suspend verification.",
                );
              }
            });
          }}
        >
          Suspend verification
        </Button>
      )}
      {provider.isActive ? (
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => setConfirmDeactivate(true)}
        >
          Deactivate
        </Button>
      ) : (
        <Button
          type="button"
          disabled={pending}
          onClick={() => {
            guard(async () => {
              try {
                const token = await getBrowserAccessToken();
                if (!token) {
                  throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
                }
                await activateService(token, serviceId);
                setStatus("success");
                setMessage("Provider activated.");
                await refresh();
              } catch (error) {
                setStatus("error");
                setMessage(
                  error instanceof ApiError
                    ? error.message
                    : "Unable to activate provider.",
                );
              }
            });
          }}
        >
          Activate
        </Button>
      )}
    </div>
  ) : null;

  return (
    <div className="page-shell space-y-4">
      <article className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5 text-sm text-foreground">
        <EntityIdentity
          title={provider.name}
          subtitle={
            <span className="flex flex-wrap items-center gap-2 capitalize">
              <StatusBadge value={provider.providerKind ?? "VENDOR"} />
              <StatusBadge value={provider.category} />
              {provider.verificationStatus ? (
                <StatusBadge value={provider.verificationStatus} />
              ) : null}
              <StatusBadge value={provider.isActive ? "ACTIVE" : "INACTIVE"} />
            </span>
          }
          showAvatar={false}
          trailing={manageActions}
        />

        <dl className="space-y-3 border-t border-border/60 pt-4">
          <DetailRow label={t("detail.contact")}>
            {provider.contactPerson}
          </DetailRow>
          <DetailRow label={t("detail.phone")}>
            <a
              href={telHref(provider.phone)}
              className="text-foreground underline-offset-4 hover:underline"
            >
              {formatIndianPhone(provider.phone)}
            </a>
          </DetailRow>
          <DetailRow label={t("detail.whatsapp")}>
            {whatsapp && provider.whatsappNumber ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="text-foreground underline-offset-4 hover:underline"
              >
                {formatIndianPhone(provider.whatsappNumber)}
              </a>
            ) : null}
          </DetailRow>
          <DetailRow label="Description">{provider.description}</DetailRow>
          <DetailRow label={t("detail.address")}>{provider.address}</DetailRow>
          <DetailRow label="Current address">
            {provider.currentAddress}
          </DetailRow>
          <DetailRow label="Permanent address">
            {provider.permanentAddress}
          </DetailRow>
          <DetailRow label="Emergency contact name">
            {provider.emergencyContactName}
          </DetailRow>
          <DetailRow label="Emergency contact phone">
            {provider.emergencyContactPhone
              ? formatIndianPhone(provider.emergencyContactPhone)
              : null}
          </DetailRow>
          <DetailRow label="Employment start">
            {formatOptionalInstant(provider.employmentStartAt, intl)}
          </DetailRow>
          <DetailRow label="Employment end">
            {formatOptionalInstant(provider.employmentEndAt, intl)}
          </DetailRow>
          <DetailRow label="Verified at">
            {formatOptionalInstant(provider.verifiedAt, intl)}
          </DetailRow>
          <DetailRow label="Verified by">
            {provider.verifiedByUserId}
          </DetailRow>
          <DetailRow label="Photo on file">
            {provider.photoStorageKey ? "Yes" : "No"}
          </DetailRow>
          <DetailRow label="Created">
            {formatOptionalInstant(provider.createdAt, intl)}
          </DetailRow>
          <DetailRow label="Updated">
            {formatOptionalInstant(provider.updatedAt, intl)}
          </DetailRow>
          <DetailRow label="Created by">{provider.createdByUserId}</DetailRow>
        </dl>
      </article>

      <article className="surface-card space-y-3 px-4 py-4 sm:px-5 sm:py-5 text-sm">
        <h2 className="text-sm font-semibold text-foreground">
          Flat associations
        </h2>
        {provider.unitAssociations && provider.unitAssociations.length > 0 ? (
          <ul className="divide-y divide-border/60">
            {provider.unitAssociations.map((row) => (
              <li key={row.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                <p className="font-medium text-foreground">
                  {row.buildingCode}-{row.unitNumber}
                </p>
                <p className="text-muted-foreground capitalize">
                  {row.status.replaceAll("_", " ")}
                  {" · "}
                  {formatOptionalInstant(row.employmentStartAt, intl)}
                  {row.employmentEndAt
                    ? ` → ${formatOptionalInstant(row.employmentEndAt, intl)}`
                    : ""}
                </p>
                {row.approvedAt ? (
                  <p className="text-xs text-muted-foreground">
                    Approved {formatOptionalInstant(row.approvedAt, intl)}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">No flat associations.</p>
        )}
      </article>

      <IdentityDocumentsPanel
        documents={docsQuery.data ?? []}
        canUpload={canManage}
        loading={docsQuery.isLoading}
        unavailable={docsQuery.isError}
        onUpload={async (input) => {
          const token = await getBrowserAccessToken();
          if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
          await uploadServiceIdentityDocument(token, serviceId, input);
        }}
        onChanged={refresh}
      />

      <AuthStatus status={status} message={message} />

      <ConfirmDialog
        open={confirmDeactivate}
        title="Deactivate this provider?"
        description="Residents will no longer see it in the directory."
        confirmLabel="Deactivate"
        pending={pending}
        onCancel={() => setConfirmDeactivate(false)}
        onConfirm={() => {
          setConfirmDeactivate(false);
          guard(async () => {
            try {
              const token = await getBrowserAccessToken();
              if (!token) {
                throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
              }
              await deactivateService(token, serviceId);
              setStatus("success");
              setMessage("Provider deactivated.");
              await refresh();
            } catch (error) {
              setStatus("error");
              setMessage(
                error instanceof ApiError
                  ? error.message
                  : "Unable to deactivate provider.",
              );
            }
          });
        }}
      />
    </div>
  );
}
