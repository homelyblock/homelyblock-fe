/** Sign out after this much time with no pointer, key, or scroll activity. */
export const IDLE_LIMIT_MS = 15 * 60 * 1000;

export const IDLE_ACTIVITY_KEY = "hb-last-active";

export function idleExpired(
  lastActive: number | null,
  now: number,
  limitMs = IDLE_LIMIT_MS,
): boolean {
  if (lastActive == null || !Number.isFinite(lastActive)) return false;
  return now - lastActive >= limitMs;
}
