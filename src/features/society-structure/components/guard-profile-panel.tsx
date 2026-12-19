"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { controlClassName } from "@/components/ui/control";
import { Field } from "@/features/auth/components/field";
import { PhoneField } from "@/components/ui/phone-field";
import { INDIAN_PHONE_MESSAGE, isIndianMobile, localIndianMobile } from "@/lib/indian-phone";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { IdentityDocumentsPanel } from "@/features/services/components/identity-documents-panel";
import type { IdentityDocument } from "@/features/services/types";
import { ApiError } from "@/services/api-client";
import {
  fetchGuardIdentityDocuments,
  fetchGuardProfile,
  updateGuardProfile,
  uploadGuardIdentityDocument,
  type SecurityGuardProfile,
} from "../guard-profile-api";

type Props = {
  societyId: string;
  membershipId: string;
  canManage: boolean;
};

export function GuardProfilePanel({
  societyId,
  membershipId,
  canManage,
}: Props) {
  const [profile, setProfile] = useState<SecurityGuardProfile | null>(null);
  const [documents, setDocuments] = useState<IdentityDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsUnavailable, setDocsUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [employer, setEmployer] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [shiftAssignment, setShiftAssignment] = useState("");
  const [employmentStatus, setEmploymentStatus] = useState("ACTIVE");
  const [currentAddress, setCurrentAddress] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("UNVERIFIED");

  const loadDocuments = useCallback(async () => {
    setDocsLoading(true);
    try {
      const token = await getBrowserAccessToken();
      if (!token) return;
      const docs = await fetchGuardIdentityDocuments(
        token,
        societyId,
        membershipId,
      );
      setDocuments(docs);
      setDocsUnavailable(false);
    } catch {
      setDocuments([]);
      setDocsUnavailable(true);
    } finally {
      setDocsLoading(false);
    }
  }, [societyId, membershipId]);

  useEffect(() => {
    void (async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) return;
        const data = await fetchGuardProfile(token, societyId, membershipId);
        setProfile(data);
        setEmployeeId(data.employeeId ?? "");
        setEmployer(data.employer ?? "");
        setJoiningDate(data.joiningDate ?? "");
        setShiftAssignment(data.shiftAssignment ?? "");
        setEmploymentStatus(data.employmentStatus);
        setCurrentAddress(data.currentAddress ?? "");
        setPermanentAddress(data.permanentAddress ?? "");
        setEmergencyContactName(data.emergencyContactName ?? "");
        setEmergencyContactPhone(localIndianMobile(data.emergencyContactPhone));
        setVerificationStatus(data.verificationStatus);
        setError(null);
        await loadDocuments();
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Unable to load guard profile",
        );
      }
    })();
  }, [societyId, membershipId, loadDocuments]);

  if (!canManage) {
    return null;
  }

  async function onSave() {
    const phone = emergencyContactPhone.trim();
    if (phone && !isIndianMobile(phone)) {
      setError(INDIAN_PHONE_MESSAGE);
      return;
    }
    setPending(true);
    try {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      const saved = await updateGuardProfile(token, societyId, membershipId, {
        employeeId: employeeId || null,
        employer: employer || null,
        joiningDate: joiningDate || null,
        shiftAssignment: shiftAssignment || null,
        employmentStatus: employmentStatus as SecurityGuardProfile["employmentStatus"],
        currentAddress: currentAddress || null,
        permanentAddress: permanentAddress || null,
        emergencyContactName: emergencyContactName || null,
        emergencyContactPhone: phone || null,
        verificationStatus:
          verificationStatus as SecurityGuardProfile["verificationStatus"],
      });
      setProfile(saved);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save profile");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="space-y-3 rounded-lg border border-border/70 p-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Security guard profile
          </h3>
          <p className="text-xs text-muted-foreground">
            Admin-managed employment and contact details. Identity documents stay
            restricted.
          </p>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!profile ? (
          <p className="text-sm text-muted-foreground">Loading profile…</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id="employeeId"
              label="Employee ID"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            />
            <Field
              id="employer"
              label="Employer"
              value={employer}
              onChange={(e) => setEmployer(e.target.value)}
            />
            <Field
              id="joiningDate"
              label="Joining date"
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />
            <Field
              id="shiftAssignment"
              label="Shift"
              value={shiftAssignment}
              onChange={(e) => setShiftAssignment(e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                className="block text-sm font-medium"
                htmlFor="employmentStatus"
              >
                Employment status
              </label>
              <select
                id="employmentStatus"
                className={controlClassName}
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value)}
              >
                {["ACTIVE", "INACTIVE", "SUSPENDED", "TERMINATED"].map(
                  (value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                className="block text-sm font-medium"
                htmlFor="verificationStatus"
              >
                Verification
              </label>
              <select
                id="verificationStatus"
                className={controlClassName}
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value)}
              >
                {[
                  "UNVERIFIED",
                  "PENDING",
                  "VERIFIED",
                  "REJECTED",
                  "SUSPENDED",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <Field
              id="currentAddress"
              label="Current address"
              value={currentAddress}
              onChange={(e) => setCurrentAddress(e.target.value)}
            />
            <Field
              id="permanentAddress"
              label="Permanent address"
              value={permanentAddress}
              onChange={(e) => setPermanentAddress(e.target.value)}
            />
            <Field
              id="emergencyContactName"
              label="Emergency contact"
              value={emergencyContactName}
              onChange={(e) => setEmergencyContactName(e.target.value)}
            />
            <PhoneField
              id="emergencyContactPhone"
              label="Emergency phone"
              value={emergencyContactPhone}
              onChange={(e) => setEmergencyContactPhone(e.target.value)}
              error={
                emergencyContactPhone && !isIndianMobile(emergencyContactPhone)
                  ? [INDIAN_PHONE_MESSAGE]
                  : undefined
              }
            />
            <div className="sm:col-span-2">
              <Button
                type="button"
                disabled={pending}
                onClick={() => void onSave()}
              >
                {pending ? "Saving…" : "Save guard profile"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {profile ? (
        <IdentityDocumentsPanel
          documents={documents}
          canUpload={canManage}
          loading={docsLoading}
          unavailable={docsUnavailable}
          onUpload={async (input) => {
            const token = await getBrowserAccessToken();
            if (!token) {
              throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
            }
            await uploadGuardIdentityDocument(
              token,
              societyId,
              membershipId,
              input,
            );
          }}
          onChanged={loadDocuments}
        />
      ) : null}
    </div>
  );
}
