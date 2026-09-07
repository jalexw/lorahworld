import { describe, expect, test } from "bun:test";
import {
  formatRespawnCountdown,
  getRespawnCountdown,
} from "./respawn-countdown";

describe("getRespawnCountdown", () => {
  test("counts whole seconds to a future spawn tick at the tickrate", () => {
    expect(
      getRespawnCountdown({ spawn_tick: 400, server_tick: 200, tickrate: 40 }),
    ).toEqual({ scheduled: true, seconds_remaining: 5 });
  });

  test("rounds partial seconds up so it only reads 0 at the spawn tick", () => {
    expect(
      getRespawnCountdown({ spawn_tick: 201, server_tick: 200, tickrate: 40 })
        .seconds_remaining,
    ).toBe(1);
    expect(
      getRespawnCountdown({ spawn_tick: 241, server_tick: 200, tickrate: 40 })
        .seconds_remaining,
    ).toBe(2);
  });

  test("is not scheduled when the spawn tick is now or in the past", () => {
    // A player who just died still holds the spawn tick of the life that
    // ended; the server schedules the new one on the following tick
    expect(
      getRespawnCountdown({ spawn_tick: 200, server_tick: 200, tickrate: 40 }),
    ).toEqual({ scheduled: false, seconds_remaining: 0 });
    expect(
      getRespawnCountdown({ spawn_tick: 10, server_tick: 200, tickrate: 40 }),
    ).toEqual({ scheduled: false, seconds_remaining: 0 });
  });

  test("is not scheduled while any input is still unknown", () => {
    expect(
      getRespawnCountdown({ spawn_tick: null, server_tick: 200, tickrate: 40 })
        .scheduled,
    ).toBe(false);
    expect(
      getRespawnCountdown({ spawn_tick: 400, server_tick: null, tickrate: 40 })
        .scheduled,
    ).toBe(false);
    expect(
      getRespawnCountdown({ spawn_tick: 400, server_tick: 200, tickrate: null })
        .scheduled,
    ).toBe(false);
    expect(
      getRespawnCountdown({ spawn_tick: 400, server_tick: 200, tickrate: 0 })
        .scheduled,
    ).toBe(false);
  });
});

describe("formatRespawnCountdown", () => {
  test("shows the countdown while a respawn is scheduled", () => {
    expect(
      formatRespawnCountdown({ scheduled: true, seconds_remaining: 5 }),
    ).toBe("Respawning in 5 seconds");
    expect(
      formatRespawnCountdown({ scheduled: true, seconds_remaining: 1 }),
    ).toBe("Respawning in 1 second");
  });

  test("holds until the server schedules one", () => {
    expect(
      formatRespawnCountdown({ scheduled: false, seconds_remaining: 0 }),
    ).toBe("Respawn pending…");
  });
});
