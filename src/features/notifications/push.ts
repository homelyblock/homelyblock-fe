import { getBrowserAccessToken } from "@/features/auth/browser-session";
import {
  isIosDevice,
  isStandaloneDisplay,
} from "@/features/pwa/install-state";
import { requestSkipWaiting } from "@/features/pwa/register-sw";
import {
  fetchPushConfig,
  removePushSubscription,
  savePushSubscription,
} from "./api";

export type PushState =
  /** This browser cannot do it, or the server has no push keys. */
  | "unavailable"
  /** iPhone and iPad allow push only for an app on the Home Screen. */
  | "needs-install"
  | "blocked"
  | "off"
  | "on";

async function currentRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  // Not `.ready`: that never settles when no worker is registered (local dev).
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

export async function readPushState(): Promise<PushState> {
  const token = await getBrowserAccessToken();
  if (!token) return "unavailable";
  const config = await fetchPushConfig(token);
  if (!config.enabled) return "unavailable";
  if (isIosDevice() && !isStandaloneDisplay()) return "needs-install";
  if (!("PushManager" in window) || !("Notification" in window)) {
    return "unavailable";
  }
  const registration = await currentRegistration();
  if (!registration) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  return (await registration.pushManager.getSubscription()) ? "on" : "off";
}

/** Call from a click: browsers ignore permission requests without one. */
export async function enablePush(locale: string): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "off";

  const token = await getBrowserAccessToken();
  const registration = await currentRegistration();
  if (!token || !registration) return "unavailable";
  const { publicKey } = await fetchPushConfig(token);
  if (!publicKey) return "unavailable";

  // A subscription made with an older server key cannot be reused.
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeKey(publicKey),
  });
  try {
    await save(token, subscription, locale);
  } catch (error) {
    await subscription.unsubscribe().catch(() => false);
    throw error;
  }
  // An older worker that is still active would not show the messages.
  await requestSkipWaiting(registration);
  return "on";
}

export async function disablePush(): Promise<void> {
  const registration = await currentRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  const token = await getBrowserAccessToken();
  try {
    if (token) await removePushSubscription(token, subscription.endpoint);
  } finally {
    // Even if the API is unreachable, this device stops receiving.
    await subscription.unsubscribe();
  }
}

/**
 * Links an existing subscription to whoever is signed in now, in their
 * language. Never prompts. Failure only means the next visit tries again.
 */
export async function syncPush(locale: string): Promise<void> {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    const registration = await currentRegistration();
    const subscription = await registration?.pushManager?.getSubscription();
    if (!subscription) return;
    const token = await getBrowserAccessToken();
    if (token) await save(token, subscription, locale);
  } catch {
    // Push is optional.
  }
}

const SIGN_OUT_WAIT_MS = 3_000;

/**
 * For an explicit sign-out only. The 15-minute idle sign-out keeps push on,
 * otherwise nobody would hear about a visitor while the phone is in a pocket.
 */
export async function disablePushForSignOut(): Promise<void> {
  await Promise.race([
    disablePush().catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, SIGN_OUT_WAIT_MS)),
  ]);
}

async function save(
  token: string,
  subscription: PushSubscription,
  locale: string,
): Promise<void> {
  const { keys } = subscription.toJSON();
  if (!keys?.p256dh || !keys.auth) throw new Error("Push keys are missing");
  await savePushSubscription(token, {
    endpoint: subscription.endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    locale,
  });
}

function decodeKey(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
