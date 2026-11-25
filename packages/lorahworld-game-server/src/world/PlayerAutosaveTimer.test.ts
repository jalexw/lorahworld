import { describe, expect, test } from "bun:test";
import startPlayerAutosaveTimer, { type TScheduleRepeating } from "./player-autosave-timer";

/** A schedule the test fires by hand. */
function manualSchedule() {
  const scheduled: { fn: () => void; ms: number; cancelled: boolean }[] = [];
  const schedule: TScheduleRepeating = (fn, ms) => {
    const entry = { fn, ms, cancelled: false };
    scheduled.push(entry);
    return (): void => {
      entry.cancelled = true;
    };
  };
  const fire = (): void => {
    for (const entry of scheduled) {
      if (!entry.cancelled) {
        entry.fn();
      }
    }
  };
  return { schedule, scheduled, fire };
}

describe("startPlayerAutosaveTimer", () => {
  test("asks for an autosave every interval until stopped", () => {
    const { schedule, scheduled, fire } = manualSchedule();
    let asked = 0;
    const timer = startPlayerAutosaveTimer({
      intervalMs: 30_000,
      autosave: (): number => ++asked,
      schedule,
    });
    expect(timer.enabled).toBe(true);
    expect(scheduled.map((entry) => entry.ms)).toEqual([30_000]);
    fire();
    fire();
    expect(asked).toBe(2);

    timer.stop();
    timer.stop();
    fire();
    expect(asked).toBe(2);
  });

  test("an interval of 0 schedules nothing", () => {
    const { schedule, scheduled } = manualSchedule();
    const timer = startPlayerAutosaveTimer({ intervalMs: 0, autosave: () => 0, schedule });
    expect(timer.enabled).toBe(false);
    expect(scheduled).toEqual([]);
    timer.stop();
  });
});
