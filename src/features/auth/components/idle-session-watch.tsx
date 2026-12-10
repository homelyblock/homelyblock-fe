"use client";

import { useEffect } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { IDLE_ACTIVITY_KEY, IDLE_LIMIT_MS, idleExpired } from "../idle-session";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

function readLastActive(): number | null {
  try {
    const raw = window.localStorage.getItem(IDLE_ACTIVITY_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function writeLastActive(now = Date.now()) {
  try {
    window.localStorage.setItem(IDLE_ACTIVITY_KEY, String(now));
  } catch {
    // Private mode can block storage. The in-memory timer still covers this tab.
  }
}

/**
 * Signs out a signed-in person after 15 minutes without input.
 * Opening the app after that gap ends the session before the next screen.
 */
export function IdleSessionWatch() {
  useEffect(() => {
    let stopped = false;
    let timer = 0;
    let signedIn = false;
    const startedAt = Date.now();
    let lastActive = readLastActive() ?? startedAt;

    const mark = () => {
      if (!signedIn) return;
      lastActive = Date.now();
      writeLastActive(lastActive);
    };

    const endSession = async () => {
      if (stopped) return;
      stopped = true;
      try {
        window.localStorage.removeItem(IDLE_ACTIVITY_KEY);
      } catch {
        // ignore
      }
      const next = `${window.location.pathname}${window.location.search}`;
      try {
        const supabase = createBrowserSupabaseClient();
        await supabase.auth.signOut();
      } catch {
        // Still leave the signed-out screen if the client cannot reach auth.
      }
      const params = new URLSearchParams({ next });
      window.location.assign(`/session-expired?${params.toString()}`);
    };

    const check = () => {
      if (!signedIn) return;
      const stored = readLastActive();
      if (stored != null && stored > lastActive) lastActive = stored;
      if (idleExpired(lastActive, Date.now(), IDLE_LIMIT_MS)) {
        void endSession();
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== IDLE_ACTIVITY_KEY || !event.newValue) return;
      const value = Number(event.newValue);
      if (Number.isFinite(value)) lastActive = Math.max(lastActive, value);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") check();
    };

    const start = () => {
      if (signedIn || stopped) return;
      signedIn = true;
      const stored = readLastActive();
      if (stored != null && idleExpired(stored, Date.now(), IDLE_LIMIT_MS)) {
        void endSession();
        return;
      }
      mark();
      for (const eventName of ACTIVITY_EVENTS) {
        window.addEventListener(eventName, mark, { passive: true });
      }
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("storage", onStorage);
      timer = window.setInterval(check, 30_000);
    };

    const stop = () => {
      signedIn = false;
      window.clearInterval(timer);
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, mark);
      }
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };

    let supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
    try {
      supabase = createBrowserSupabaseClient();
    } catch {
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (stopped) return;
      if (data.session) start();
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (stopped) return;
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED")) {
        start();
        return;
      }
      if (event === "SIGNED_OUT") stop();
    });

    return () => {
      stopped = true;
      stop();
      subscription.subscription.unsubscribe();
    };
  }, []);

  return null;
}
