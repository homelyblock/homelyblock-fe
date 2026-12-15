"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { controlClassName } from "@/components/ui/control";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchServices } from "@/features/services/api";
import type { ServiceProvider } from "@/features/services/types";
import { regularAccessFormSchema } from "@/features/services/schemas";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { preservedSubmit } from "@/lib/form-submit";
import { ApiError } from "@/services/api-client";
import { createRegularAccess } from "../api";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Props = {
  societyId: string;
  defaultUnitId?: string | null;
};

export function RegularAccessForm({ societyId, defaultUnitId }: Props) {
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [staff, setStaff] = useState<ServiceProvider[]>([]);
  const [serviceProviderId, setServiceProviderId] = useState("");
  const [unitId, setUnitId] = useState(defaultUnitId ?? "");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [purpose, setPurpose] = useState("Household staff");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("12:00");
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    void (async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) return;
        const data = await fetchServices(token, societyId, {
          providerKind: "HOUSEHOLD_STAFF",
          active: true,
          limit: 100,
        });
        setStaff(data.items);
        if (data.items[0]) setServiceProviderId(data.items[0].id);
      } catch {
        setStaff([]);
      }
    })();
  }, [societyId]);

  function toggleDay(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  function onSubmit() {
    const validFromIso = validFrom
      ? new Date(validFrom).toISOString().replace(/\.\d{3}Z$/, "+00:00")
      : "";
    const validToIso = validTo
      ? new Date(validTo).toISOString().replace(/\.\d{3}Z$/, "+00:00")
      : "";
    // Prefer explicit offset for India local datetime-local values
    const fromLocal = validFrom
      ? `${validFrom.length === 16 ? `${validFrom}:00` : validFrom}+05:30`
      : "";
    const toLocal = validTo
      ? `${validTo.length === 16 ? `${validTo}:00` : validTo}+05:30`
      : "";

    const parsed = regularAccessFormSchema.safeParse({
      serviceProviderId,
      unitId,
      validFrom: fromLocal || validFromIso,
      validTo: toLocal || validToIso,
      purpose,
      schedule: [{ daysOfWeek, startTime, endTime }],
    });
    if (!parsed.success) {
      const next: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(
        parsed.error.flatten().fieldErrors,
      )) {
        if (value?.length) next[key] = value;
      }
      setFieldErrors(next);
      setStatus("error");
      setMessage("Check the highlighted fields.");
      return;
    }
    setFieldErrors({});
    guard(async () => {
      try {
        const token = await getBrowserAccessToken();
        if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
        const created = await createRegularAccess(token, societyId, parsed.data);
        setStatus("success");
        setMessage("Regular access created.");
        router.push(`/societies/${societyId}/visitors/regular/${created.id}`);
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Unable to create regular access.",
        );
      }
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="New regular visitor access"
        description="Grant time-bounded, schedule-based entry for household staff. Access expires automatically."
      />
      <AuthStatus status={status} message={message} />
      <form
        noValidate
        onSubmit={preservedSubmit(onSubmit)}
        className="surface-card space-y-4 px-4 py-4 sm:px-5 sm:py-5"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="serviceProviderId"
            className="block text-sm font-medium"
          >
            Household staff
          </label>
          <select
            id="serviceProviderId"
            value={serviceProviderId}
            onChange={(e) => setServiceProviderId(e.target.value)}
            className={controlClassName}
          >
            {staff.length === 0 ? (
              <option value="">No household staff found</option>
            ) : (
              staff.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.category.replaceAll("_", " ")})
                </option>
              ))
            )}
          </select>
        </div>
        <Field
          id="unitId"
          name="unitId"
          label="Unit ID"
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
          error={fieldErrors.unitId}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="validFrom"
            name="validFrom"
            label="Valid from"
            type="datetime-local"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
            error={fieldErrors.validFrom}
          />
          <Field
            id="validTo"
            name="validTo"
            label="Valid to"
            type="datetime-local"
            value={validTo}
            onChange={(e) => setValidTo(e.target.value)}
            error={fieldErrors.validTo}
          />
        </div>
        <Field
          id="purpose"
          name="purpose"
          label="Purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        />
        <div className="space-y-2">
          <p className="text-sm font-medium">Schedule days</p>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((label, day) => (
              <button
                key={label}
                type="button"
                onClick={() => toggleDay(day)}
                className={`rounded-md border px-2.5 py-1 text-sm ${
                  daysOfWeek.includes(day)
                    ? "border-foreground bg-foreground text-background"
                    : "border-border"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="startTime"
            name="startTime"
            label="Start time"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Field
            id="endTime"
            name="endTime"
            label="End time"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={pending || !serviceProviderId}>
          {pending ? "Saving…" : "Create access grant"}
        </Button>
      </form>
    </div>
  );
}
