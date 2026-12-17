"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { controlClassName } from "@/components/ui/control";
import { FormBusy } from "@/components/ui/form-busy";
import { OptionSearch } from "@/components/ui/option-search";
import { Spinner } from "@/components/ui/spinner";
import { AuthStatus } from "@/features/auth/components/auth-status";
import { Field } from "@/features/auth/components/field";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { fetchServices } from "@/features/services/api";
import { regularAccessFormSchema } from "@/features/services/schemas";
import { fetchUnits } from "@/features/society-structure/api";
import { formatUnitLabel } from "@/features/society-structure/unit-label";
import { formatDateTimeLocalIndia } from "@/lib/format-date";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { preservedSubmit } from "@/lib/form-submit";
import { ApiError } from "@/services/api-client";
import { createRegularAccess } from "../api";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function defaultValidFrom() {
  return formatDateTimeLocalIndia();
}

function defaultValidTo() {
  const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  end.setHours(20, 0, 0, 0);
  return formatDateTimeLocalIndia(end);
}

type Props = {
  societyId: string;
  defaultUnitId?: string | null;
  /** When true and no default unit, load the units picker (admins / gate roles). */
  allowUnitPicker?: boolean;
};

export function RegularAccessForm({
  societyId,
  defaultUnitId,
  allowUnitPicker = false,
}: Props) {
  const router = useRouter();
  const { pending, guard } = useSubmitGuard();
  const [serviceProviderId, setServiceProviderId] = useState("");
  const [unitSearch, setUnitSearch] = useState("");
  const [unitId, setUnitId] = useState(defaultUnitId ?? "");
  const [validFrom, setValidFrom] = useState(defaultValidFrom);
  const [validTo, setValidTo] = useState(defaultValidTo);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("12:00");
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | undefined>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const staffQuery = useQuery({
    queryKey: ["services", societyId, "HOUSEHOLD_STAFF", "active"],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchServices(token, societyId, {
        providerKind: "HOUSEHOLD_STAFF",
        active: true,
        limit: 100,
      });
    },
  });

  const unitsQuery = useQuery({
    queryKey: ["units", societyId, "regular-access", unitSearch],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchUnits(token, societyId, {
        limit: 100,
        ...(unitSearch.trim() ? { q: unitSearch.trim() } : {}),
      });
    },
    enabled: !defaultUnitId && allowUnitPicker,
  });

  useEffect(() => {
    const first = staffQuery.data?.items[0];
    if (first && !serviceProviderId) setServiceProviderId(first.id);
  }, [staffQuery.data, serviceProviderId]);

  useEffect(() => {
    if (defaultUnitId) setUnitId(defaultUnitId);
  }, [defaultUnitId]);

  function toggleDay(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  function onSubmit() {
    const fromLocal = validFrom
      ? `${validFrom.length === 16 ? `${validFrom}:00` : validFrom}+05:30`
      : "";
    const toLocal = validTo
      ? `${validTo.length === 16 ? `${validTo}:00` : validTo}+05:30`
      : "";

    const parsed = regularAccessFormSchema.safeParse({
      serviceProviderId,
      unitId,
      validFrom: fromLocal,
      validTo: toLocal,
      purpose: "Household staff",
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
        return "hold";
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

  const staff = staffQuery.data?.items ?? [];
  const lockedUnit = Boolean(defaultUnitId);

  return (
    <div className="space-y-4">
      <BackLink
        href={`/societies/${societyId}/visitors/regular`}
        labelKey="nav.regularVisitors"
        title="New regular visitor access"
      />
      <PageHeader
        title="New regular visitor access"
        hideTitle
        description="Pick staff, unit, and visiting hours. Access ends automatically when validity expires."
      />
      <AuthStatus status={status} message={message} />
      <FormBusy
        active={pending}
        label={status === "success" ? "Opening access…" : "Saving…"}
      >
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
            {staffQuery.isLoading ? (
              <Spinner label="Loading staff…" />
            ) : (
              <select
                id="serviceProviderId"
                value={serviceProviderId}
                disabled={pending}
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
            )}
            {staffQuery.isError ? (
              <p className="text-sm text-destructive">
                Could not load household staff.
              </p>
            ) : null}
          </div>

          {lockedUnit ? (
            <input type="hidden" name="unitId" value={unitId} />
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="regular-unit"
                className="block text-sm font-medium text-foreground"
              >
                Unit
              </label>
              <OptionSearch
                id="regular-unit-search"
                label="Find unit"
                value={unitSearch}
                onChange={setUnitSearch}
                total={unitsQuery.data?.total}
                shown={unitsQuery.data?.items.length}
                requireSubmit
              />
              <select
                id="regular-unit"
                name="unitId"
                value={unitId}
                disabled={pending}
                onChange={(event) => setUnitId(event.target.value)}
                className={controlClassName}
              >
                <option value="" disabled>
                  Select unit
                </option>
                {(unitsQuery.data?.items ?? []).map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {formatUnitLabel(unit)}
                  </option>
                ))}
              </select>
              {fieldErrors.unitId ? (
                <p className="text-sm text-destructive">
                  {fieldErrors.unitId[0]}
                </p>
              ) : null}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="validFrom"
              name="validFrom"
              label="Valid from"
              type="datetime-local"
              value={validFrom}
              disabled={pending}
              onChange={(e) => setValidFrom(e.target.value)}
              error={fieldErrors.validFrom}
            />
            <Field
              id="validTo"
              name="validTo"
              label="Valid to"
              type="datetime-local"
              value={validTo}
              disabled={pending}
              onChange={(e) => setValidTo(e.target.value)}
              error={fieldErrors.validTo}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Visit days</p>
            <div className="flex flex-wrap gap-2">
              {DAY_LABELS.map((label, day) => (
                <button
                  key={label}
                  type="button"
                  disabled={pending}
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
              disabled={pending}
              onChange={(e) => setStartTime(e.target.value)}
            />
            <Field
              id="endTime"
              name="endTime"
              label="End time"
              type="time"
              value={endTime}
              disabled={pending}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={pending || !serviceProviderId || !unitId}>
            {pending
              ? status === "success"
                ? "Opening…"
                : "Saving…"
              : "Create access grant"}
          </Button>
        </form>
      </FormBusy>
    </div>
  );
}
