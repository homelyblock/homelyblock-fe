import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { IDLE_LIMIT_MS, idleExpired } from "./idle-session.ts";

describe("idle session", () => {
  it("keeps a fresh session signed in", () => {
    const now = 1_000_000;
    assert.equal(idleExpired(now - 14 * 60 * 1000, now), false);
    assert.equal(idleExpired(null, now), false);
  });

  it("expires at 15 minutes of inactivity", () => {
    const now = 1_000_000;
    assert.equal(idleExpired(now - IDLE_LIMIT_MS, now), true);
    assert.equal(idleExpired(now - IDLE_LIMIT_MS - 1, now), true);
  });
});
