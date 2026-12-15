"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  checkboxClassName,
  checkboxFieldClassName,
  controlClassName,
} from "@/components/ui/control";
import { Field } from "@/features/auth/components/field";
import { formatDateTime } from "@/lib/format-date";
import { useI18n } from "@/i18n/provider";
import { ApiError } from "@/services/api-client";
import {
  IDENTITY_DOCUMENT_TYPES,
  type IdentityDocument,
  type IdentityDocumentSide,
  type IdentityDocumentType,
} from "../types";

export type IdentityDocumentUploadInput = {
  file: File;
  documentType: IdentityDocumentType;
  consent: boolean;
  displayLastFour?: string;
  documentSide?: IdentityDocumentSide;
};

type Props = {
  documents: IdentityDocument[];
  canUpload: boolean;
  loading?: boolean;
  unavailable?: boolean;
  onUpload: (input: IdentityDocumentUploadInput) => Promise<void>;
  onChanged: () => Promise<unknown> | void;
};

export function IdentityDocumentsPanel({
  documents,
  canUpload,
  loading,
  unavailable,
  onUpload,
  onChanged,
}: Props) {
  const { intl } = useI18n();
  const [documentType, setDocumentType] =
    useState<IdentityDocumentType>("AADHAAR");
  const [documentSide, setDocumentSide] =
    useState<IdentityDocumentSide>("FRONT");
  const [lastFour, setLastFour] = useState("");
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isAadhaar = documentType === "AADHAAR";

  async function handleUpload() {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      if (!file) throw new ApiError("Choose a file", 400, "BAD_REQUEST");
      if (!consent) {
        throw new ApiError(
          "Consent is required to store identity documents",
          400,
          "CONSENT_REQUIRED",
        );
      }
      if (isAadhaar && documentSide !== "FRONT" && documentSide !== "BACK") {
        throw new ApiError(
          "Aadhaar requires front or back",
          400,
          "BAD_REQUEST",
        );
      }
      await onUpload({
        file,
        documentType,
        consent,
        displayLastFour: lastFour || undefined,
        documentSide: isAadhaar ? documentSide : "SINGLE",
      });
      setFile(null);
      setConsent(false);
      setLastFour("");
      setMessage(
        isAadhaar
          ? `Aadhaar ${documentSide.toLowerCase()} saved (last 4 only; encrypted).`
          : "Identity document saved.",
      );
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="surface-card space-y-3 px-4 py-4 sm:px-5 sm:py-5 text-sm">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Identity documents
        </h2>
        <p className="text-xs text-muted-foreground">
          Optional. Aadhaar is consent-gated: front and back photos are stored
          encrypted. Only the last 4 digits are kept for display — never the
          full number. Guards cannot access these files.
        </p>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading documents…</p>
      ) : unavailable ? (
        <p className="text-muted-foreground">
          Identity documents are not available for your role, or storage is
          disabled.
        </p>
      ) : documents.length > 0 ? (
        <ul className="divide-y divide-border/60">
          {documents.map((doc) => (
            <li key={doc.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
              <p className="font-medium text-foreground capitalize">
                {doc.documentType.replaceAll("_", " ")}
                {doc.documentSide && doc.documentSide !== "SINGLE"
                  ? ` · ${doc.documentSide.toLowerCase()}`
                  : ""}
                {doc.displayLastFour ? ` · ****${doc.displayLastFour}` : ""}
              </p>
              <p className="text-muted-foreground">
                {doc.originalFilename} · {doc.contentType} ·{" "}
                {Math.round(doc.sizeBytes / 1024)} KB
              </p>
              <p className="text-xs text-muted-foreground">
                Uploaded {formatDateTime(doc.createdAt, intl)} · consent{" "}
                {formatDateTime(doc.consentGivenAt, intl)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No identity documents on file.</p>
      )}

      {canUpload && !unavailable ? (
        <div className="space-y-3 border-t border-border/60 pt-3">
          <p className="text-sm font-medium text-foreground">Upload document</p>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {message ? <p className="text-sm text-foreground">{message}</p> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium" htmlFor="doc-type">
                Document type
              </label>
              <select
                id="doc-type"
                className={controlClassName}
                value={documentType}
                onChange={(e) => {
                  const next = e.target.value as IdentityDocumentType;
                  setDocumentType(next);
                  if (next === "AADHAAR") setDocumentSide("FRONT");
                  else setDocumentSide("SINGLE");
                }}
              >
                {IDENTITY_DOCUMENT_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            {isAadhaar ? (
              <div className="space-y-1.5">
                <label className="block text-sm font-medium" htmlFor="doc-side">
                  Aadhaar side
                </label>
                <select
                  id="doc-side"
                  className={controlClassName}
                  value={documentSide}
                  onChange={(e) =>
                    setDocumentSide(e.target.value as IdentityDocumentSide)
                  }
                >
                  <option value="FRONT">Front</option>
                  <option value="BACK">Back</option>
                </select>
              </div>
            ) : null}
            <Field
              id="aadhaar-last-four"
              label={isAadhaar ? "Aadhaar last 4 digits" : "Last 4 (optional)"}
              inputMode="numeric"
              maxLength={4}
              value={lastFour}
              onChange={(e) =>
                setLastFour(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              description={
                isAadhaar
                  ? "Do not enter the full 12-digit Aadhaar number."
                  : undefined
              }
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium" htmlFor="doc-file">
                File
              </label>
              <input
                id="doc-file"
                type="file"
                accept={
                  isAadhaar
                    ? "image/jpeg,image/png,image/webp"
                    : "image/*,application/pdf"
                }
                className={controlClassName}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          <label className={checkboxFieldClassName}>
            <input
              type="checkbox"
              className={checkboxClassName}
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            I confirm the person consented to store this identity document
            {isAadhaar ? " (including Aadhaar card images)" : ""}.
          </label>
          <Button
            type="button"
            disabled={pending || !file || !consent}
            onClick={() => void handleUpload()}
          >
            {pending
              ? "Uploading…"
              : isAadhaar
                ? `Upload Aadhaar ${documentSide.toLowerCase()}`
                : "Upload document"}
          </Button>
        </div>
      ) : null}
    </article>
  );
}
