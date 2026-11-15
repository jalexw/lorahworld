import { describe, expect, test } from "bun:test";
import { MAX_CATCH_UP_TICKS, paceNextTick } from "./tick-pacing";

describe("paceNextTick", () => {
  test("waits out the rest of the period after a quick tick", () => {
    expect(paceNextTick(1000, 25, 1003)).toEqual({ due: 1025, delay: 22, skipped: 0 });
  });

  test("absorbs a late timer instead of letting it accumulate", () => {
    // The tick due at 1000 ran at 1001.4: the next is still due at 1025
    let due = 1000;
    let now = 1000;
    for (let tick = 0; tick < 40; tick++) {
      now += 1.4; // the timer fires late, then the tick takes no time
      const pace = paceNextTick(due, 25, now);
      due = pace.due;
      now += pace.delay;
    }
    // 40 ticks a second, not 38
    expect(due).toBe(1000 + 40 * 25);
  });

  test("runs overdue ticks back to back after a slow one", () => {
    const pace = paceNextTick(1000, 25, 1090);
    expect(pace).toEqual({ due: 1025, delay: 0, skipped: 0 });
  });

  test("re-anchors on now after a stall too long to catch up", () => {
    const now = 1000 + 25 * (MAX_CATCH_UP_TICKS + 3);
    const pace = paceNextTick(1000, 25, now);
    expect(pace.due).toBe(now);
    expect(pace.delay).toBe(0);
    expect(pace.skipped).toBe(MAX_CATCH_UP_TICKS + 2);
  });
});
