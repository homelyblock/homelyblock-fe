"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/i18n/provider";
import {
  disablePush,
  enablePush,
  readPushState,
  type PushState,
} from "../push";

export function PushToggle() {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data: state } = useQuery({
    queryKey: ["push-state"],
    queryFn: readPushState,
    staleTime: 0,
  });

  // Nothing useful to offer, and in-app notifications still work.
  if (!state || state === "unavailable") return null;

  const on = state === "on";
  const usable = on || state === "off";
  // Only shown when the switch alone cannot explain what to do next.
  const hint =
    state === "needs-install"
      ? t("notifications.pushInstall")
      : state === "blocked"
        ? t("notifications.pushBlocked")
        : failed
          ? t("notifications.pushFailed")
          : null;

  async function toggle() {
    setPending(true);
    setFailed(false);
    try {
      let next: PushState = "off";
      if (on) await disablePush();
      else next = await enablePush(locale);
      queryClient.setQueryData<PushState>(["push-state"], next);
    } catch {
      setFailed(true);
      void queryClient.invalidateQueries({ queryKey: ["push-state"] });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="surface-card px-4 py-2 sm:px-6">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-busy={pending}
        disabled={!usable || pending}
        onClick={() => void toggle()}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {t("notifications.pushTitle")}
        <span
          aria-hidden
          className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
            on ? "border-primary bg-primary" : "border-muted-foreground bg-muted"
          }`}
        >
          <span
            className={`size-4 rounded-full transition-transform ${
              on
                ? "translate-x-5 bg-primary-foreground"
                : "translate-x-0 bg-muted-foreground"
            }`}
          />
        </span>
      </button>
      {hint ? (
        <p role="status" className="pb-2 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </section>
  );
}
