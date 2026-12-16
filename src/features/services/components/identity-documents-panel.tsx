"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  checkboxClassName,
  checkboxFieldClassName,
  compactControlClassName,
} from "@/components/ui/control";
import { Spinner } from "@/components/ui/spinner";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { formatDateTime } from "@/lib/format-date";
import { useI18n } from "@/i18n/provider";
import { cn } from "cn";
import { ApiError } from "@/services/api-client";
import { fetchIdentityDocumentBlob } from "../api";
import type {
  IdentityDocument,
  IdentityDocumentSide,
  IdentityDocumentType,
} from "../types";

export type IdentityDocumentUploadInput = {
  file: File;
  documentType: IdentityDocumentType;
  consent: boolean;
  displayLastFour?: string;
  documentSide?: IdentityDocumentSide;
};

export type StagedIdentityUpload = IdentityDocumentUploadInput & {
  id: string;
};

type AadhaarSide = "FRONT" | "BACK";

type Props = {
  documents?: IdentityDocument[];
  canUpload: boolean;
  loading?: boolean;
  unavailable?: boolean;
  /** Immediate upload (edit / detail). */
  onUpload?: (input: IdentityDocumentUploadInput) => Promise<void>;
  onChanged?: () => Promise<unknown> | void;
  /** Create-form queue: files upload after the provider is saved. */
  stagedUploads?: StagedIdentityUpload[];
  onStagedUploadsChange?: (uploads: StagedIdentityUpload[]) => void;
  /** Render without the outer card (for embedding in another form). */
  embedded?: boolean;
};

function isImageContentType(contentType: string | null | undefined) {
  return Boolean(contentType?.startsWith("image/"));
}

function IdentityDocumentPreview({
  doc,
  fallbackFile,
}: {
  doc: IdentityDocument;
  fallbackFile?: File | null;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(isImageContentType(doc.contentType));

  useEffect(() => {
    if (!isImageContentType(doc.contentType)) {
      setLoading(false);
      return;
    }
    let objectUrl: string | null = null;
    let cancelled = false;
    setFailed(false);
    setLoading(true);
    setUrl(null);
    void (async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token || cancelled) return;
        const blob = await fetchIdentityDocumentBlob(token, doc.id);
        if (cancelled) return;
        if (!isImageContentType(blob.type) && blob.type !== "") {
          // Nest used to JSON-serialize Buffer; reject non-image payloads.
          throw new Error("Preview response was not an image");
        }
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc.id, doc.contentType]);

  if (loading) return <Spinner label="Loading…" />;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- blob URL from authenticated download
      <img
        src={url}
        alt={`Aadhaar ${doc.documentSide?.toLowerCase() ?? "card"}`}
        className="h-36 w-full rounded-lg border border-border/60 object-contain bg-muted/20"
      />
    );
  }
  if (fallbackFile) {
    return <LocalImagePreview file={fallbackFile} />;
  }
  if (failed || !url) {
    return (
      <p className="text-xs text-muted-foreground">Could not load preview</p>
    );
  }
  return null;
}

function LocalImagePreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  if (!url) {
    return (
      <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/20 text-xs text-muted-foreground">
        Preparing preview…
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- local file preview
    <img
      src={url}
      alt={file.name}
      className="h-36 w-full rounded-lg border border-border/60 object-contain bg-muted/20"
    />
  );
}

function sideLabel(side: AadhaarSide) {
  return side === "FRONT" ? "Front" : "Back";
}

export function IdentityDocumentsPanel({
  documents = [],
  canUpload,
  loading,
  unavailable,
  onUpload,
  onChanged,
  stagedUploads,
  onStagedUploadsChange,
  embedded = false,
}: Props) {
  const { intl } = useI18n();
  const queueMode = Boolean(onStagedUploadsChange);
  const frontInputId = useId();
  const backInputId = useId();
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);
  const [lastFour, setLastFour] = useState("");
  const [consent, setConsent] = useState(false);
  const [pendingSide, setPendingSide] = useState<AadhaarSide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  /** Optimistic local files shown while upload/refetch is in flight. */
  const [localFiles, setLocalFiles] = useState<
    Partial<Record<AadhaarSide, File>>
  >({});

  const aadhaarDocs = documents.filter((doc) => doc.documentType === "AADHAAR");
  const savedFront = aadhaarDocs.find((doc) => doc.documentSide === "FRONT");
  const savedBack = aadhaarDocs.find((doc) => doc.documentSide === "BACK");
  const stagedFront = stagedUploads?.find((item) => item.documentSide === "FRONT");
  const stagedBack = stagedUploads?.find((item) => item.documentSide === "BACK");

  // Drop optimistic local previews once the matching saved doc is newer than pick.
  useEffect(() => {
    setLocalFiles((prev) => {
      let next = prev;
      for (const side of ["FRONT", "BACK"] as const) {
        if (!prev[side]) continue;
        const saved = side === "FRONT" ? savedFront : savedBack;
        if (saved) {
          if (next === prev) next = { ...prev };
          delete next[side];
        }
      }
      return next;
    });
  }, [savedFront?.id, savedBack?.id, savedFront, savedBack]);

  async function handleSideFile(side: AadhaarSide, file: File | undefined) {
    if (!file) return;
    setError(null);
    setMessage(null);

    if (!consent) {
      setError("Confirm consent before uploading Aadhaar images.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Aadhaar photos must be JPEG, PNG, or WebP images.");
      return;
    }

    const payload: IdentityDocumentUploadInput = {
      file,
      documentType: "AADHAAR",
      consent: true,
      displayLastFour: lastFour || undefined,
      documentSide: side,
    };

    setLocalFiles((prev) => ({ ...prev, [side]: file }));
    setPendingSide(side);
    try {
      if (queueMode && onStagedUploadsChange) {
        const others = (stagedUploads ?? []).filter(
          (item) => item.documentSide !== side,
        );
        onStagedUploadsChange([
          ...others,
          { ...payload, id: crypto.randomUUID() },
        ]);
        setMessage(`Aadhaar ${sideLabel(side).toLowerCase()} ready to upload on save.`);
        return;
      }

      if (!onUpload) {
        throw new ApiError("Upload is not available", 400, "BAD_REQUEST");
      }
      await onUpload(payload);
      setMessage(`Aadhaar ${sideLabel(side).toLowerCase()} saved.`);
      await onChanged?.();
    } catch (err) {
      setLocalFiles((prev) => {
        const next = { ...prev };
        delete next[side];
        return next;
      });
      setError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setPendingSide(null);
    }
  }

  function removeStaged(side: AadhaarSide) {
    onStagedUploadsChange?.(
      (stagedUploads ?? []).filter((item) => item.documentSide !== side),
    );
    setLocalFiles((prev) => {
      const next = { ...prev };
      delete next[side];
      return next;
    });
  }

  function renderSideCard(side: AadhaarSide) {
    const saved = side === "FRONT" ? savedFront : savedBack;
    const staged = side === "FRONT" ? stagedFront : stagedBack;
    const local = localFiles[side] ?? staged?.file ?? null;
    const inputRef = side === "FRONT" ? frontInputRef : backInputRef;
    const inputId = side === "FRONT" ? frontInputId : backInputId;
    const busy = pendingSide === side;

    return (
      <div className="space-y-2 rounded-xl border border-border/70 bg-muted/10 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">
            {sideLabel(side)}
          </p>
          {staged ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-destructive hover:text-destructive"
              onClick={() => removeStaged(side)}
            >
              <Trash2 className="size-3.5" aria-hidden />
              <span className="sr-only">Remove {sideLabel(side)}</span>
            </Button>
          ) : null}
        </div>

        {local && (!saved || busy) ? (
          <LocalImagePreview file={local} />
        ) : saved ? (
          <IdentityDocumentPreview doc={saved} fallbackFile={local} />
        ) : local ? (
          <LocalImagePreview file={local} />
        ) : (
          <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border/80 bg-background/60 text-xs text-muted-foreground">
            No {sideLabel(side).toLowerCase()} image
          </div>
        )}

        {saved && !staged ? (
          <p className="text-[11px] text-muted-foreground">
            Uploaded {formatDateTime(saved.createdAt, intl)}
            {saved.displayLastFour ? ` · ****${saved.displayLastFour}` : ""}
          </p>
        ) : null}
        {staged ? (
          <p className="truncate text-[11px] text-muted-foreground">
            {staged.file.name} · queued
          </p>
        ) : null}

        {canUpload && !unavailable ? (
          <>
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const next = event.target.files?.[0];
                event.target.value = "";
                void handleSideFile(side, next);
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 w-full gap-1.5"
              disabled={busy || !canUpload}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus className="size-3.5" aria-hidden />
              {busy
                ? "Uploading…"
                : saved || staged || local
                  ? `Replace ${sideLabel(side)}`
                  : `Upload ${sideLabel(side)}`}
            </Button>
          </>
        ) : null}
      </div>
    );
  }

  const body = (
    <>
      {!embedded ? (
        <div>
          <h2 className="text-sm font-semibold text-foreground">Aadhaar card</h2>
          <p className="text-xs text-muted-foreground">
            Upload front and back photos. Only the last 4 digits are stored for
            display — never the full number. Guards cannot access these files.
          </p>
        </div>
      ) : null}

      {loading ? <Spinner label="Loading documents…" /> : null}
      {unavailable ? (
        <p className="text-muted-foreground">
          Identity documents are not available for your role, or storage is
          disabled.
        </p>
      ) : null}

      {!loading && !unavailable && canUpload ? (
        <div className="space-y-3">
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {message ? <p className="text-sm text-foreground">{message}</p> : null}

          <Field
            id="aadhaar-last-four"
            label="Aadhaar last 4 digits"
            inputMode="numeric"
            maxLength={4}
            disabled={Boolean(pendingSide)}
            value={lastFour}
            className={compactControlClassName}
            onChange={(e) =>
              setLastFour(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            description="Do not enter the full 12-digit Aadhaar number."
          />

          <label className={cn(checkboxFieldClassName, "min-h-9")}>
            <input
              type="checkbox"
              className={checkboxClassName}
              checked={consent}
              disabled={Boolean(pendingSide)}
              onChange={(e) => setConsent(e.target.checked)}
            />
            I confirm the person consented to store Aadhaar card images.
          </label>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {renderSideCard("FRONT")}
            {renderSideCard("BACK")}
          </div>
        </div>
      ) : null}

      {!loading &&
      !unavailable &&
      !canUpload &&
      aadhaarDocs.length === 0 ? (
        <p className="text-muted-foreground">No Aadhaar images on file.</p>
      ) : null}

      {!loading && !unavailable && !canUpload && aadhaarDocs.length > 0 ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {renderSideCard("FRONT")}
          {renderSideCard("BACK")}
        </div>
      ) : null}
    </>
  );

  if (embedded) {
    return <div className="space-y-3 text-sm">{body}</div>;
  }

  return (
    <article className="surface-card space-y-3 px-4 py-4 text-sm sm:px-5 sm:py-5">
      {body}
    </article>
  );
}
