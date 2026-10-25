import { describe, expect, test } from "bun:test";
import { sequenceRandom } from "../live-audio-test-helpers";
import {
  advanceAmbientCallTimer,
  AMBIENT_CALL_KINDS,
  AMBIENT_CALL_MAX_STEP_SECONDS,
  AMBIENT_CALL_MIN_SECONDS,
  createAmbientCallTimers,
  nextAmbientCallSeconds,
} from "./ambient-call-timers";

/** How many calls of a kind fall due over `seconds` at a density, stepping at 60 fps. */
function countCalls(kind: (typeof AMBIENT_CALL_KINDS)[number], density: number, seconds: number): number {
  const timers = createAmbientCallTimers();
  const random = sequenceRandom();
  let calls = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    if (advanceAmbientCallTimer(timers, kind, density, 1 / 60, random)) {
      calls++;
    }
  }
  return calls;
}

describe("ambient call timers", () => {
  test("a silent kind never calls, and its countdown holds", () => {
    const timers = createAmbientCallTimers();
    const before = timers.birds;
    expect(advanceAmbientCallTimer(timers, "birds", 0, 5, sequenceRandom())).toBe(false);
    expect(timers.birds).toBe(before);
  });

  test("a busier density calls more often", () => {
    for (const kind of AMBIENT_CALL_KINDS) {
      expect(countCalls(kind, 1, 120)).toBeGreaterThan(countCalls(kind, 0.2, 120));
    }
  });

  test("calls at roughly the mean interval at full density", () => {
    // Birds average 2.2 s apart at full density: ~55 over two minutes
    const calls = countCalls("birds", 1, 120);
    expect(calls).toBeGreaterThan(25);
    expect(calls).toBeLessThan(110);
  });

  test("never draws a gap shorter than the kind's floor", () => {
    for (const kind of AMBIENT_CALL_KINDS) {
      expect(nextAmbientCallSeconds(kind, 1, () => 0)).toBe(AMBIENT_CALL_MIN_SECONDS[kind]);
      expect(nextAmbientCallSeconds(kind, 1, () => 0.999999)).toBeGreaterThan(AMBIENT_CALL_MIN_SECONDS[kind]);
    }
  });

  // A tab coming back from the background hands in one huge frame
  test("a long frame fires at most one call and does not run the countdown far", () => {
    const timers = createAmbientCallTimers();
    timers.crickets = 1;
    expect(advanceAmbientCallTimer(timers, "crickets", 1, 30, sequenceRandom())).toBe(false);
    expect(timers.crickets).toBeCloseTo(1 - AMBIENT_CALL_MAX_STEP_SECONDS, 6);
  });
});
