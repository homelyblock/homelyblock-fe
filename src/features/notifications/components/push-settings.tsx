"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";
import {
  disablePush,
  enablePush,
  readPushState,
  type PushState,
} from "../push";

const BODY_KEYS: Record<Exclude<PushState, "unavailable">, string> = {
  "needs-install": "notifications.pushInstall",
  blocked: "notifications.pushBlocked",
  off: "notifications.pushOff",
  on: "notifications.pushOn",
};

export function PushSettings() {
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

  async function change(action: () => Promise<PushState>) {
    setPending(true);
    setFailed(false);
    try {
      queryClient.setQueryData<PushState>(["push-state"], await action());
    } catch {
      setFailed(true);
      void queryClient.invalidateQueries({ queryKey: ["push-state"] });
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-label={t("notifications.pushTitle")}
      className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{t("notifications.pushTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t(BODY_KEYS[state])}</p>
        {failed ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {t("notifications.pushFailed")}
          </p>
        ) : null}
      </div>
      {state === "off" ? (
        <Button
          type="button"
          disabled={pending}
          onClick={() => void change(() => enablePush(locale))}
        >
          {pending ? t("common.working") : t("notifications.pushEnable")}
        </Button>
      ) : null}
      {state === "on" ? (
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            void change(async () => {
              await disablePush();
              return "off";
            })
          }
        >
          {pending ? t("common.working") : t("notifications.pushDisable")}
        </Button>
      ) : null}
    </section>
  );
}
