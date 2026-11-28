import { describe, expect, test } from "bun:test";
import { fakeSnapshot } from "../fake-gamepad";
import {
  IDLE_MENU_REPEAT,
  MENU_REPEAT_DELAY_SECONDS,
  MENU_REPEAT_INTERVAL_SECONDS,
  heldMenuDirection,
  stepMenuRepeat,
  type IMenuRepeatState,
} from "./menu-direction";
import type { MenuDirection } from "./spatial-navigation";

describe("heldMenuDirection", () => {
  test("the D-pad points first", () => {
    expect(heldMenuDirection(fakeSnapshot({ held: ["dpadLeft"], axes: [0, 1, 0, 0] }))).toBe("left");
  });

  test("the left stick points along its stronger axis once pushed far enough", () => {
    expect(heldMenuDirection(fakeSnapshot({ axes: [0.2, -0.9, 0, 0] }))).toBe("up");
    expect(heldMenuDirection(fakeSnapshot({ axes: [0.8, 0.3, 0, 0] }))).toBe("right");
    expect(heldMenuDirection(fakeSnapshot({ axes: [0.3, 0.2, 0, 0] }))).toBeNull();
    expect(heldMenuDirection(fakeSnapshot())).toBeNull();
  });
});

describe("stepMenuRepeat", () => {
  /** Pulses over `seconds` of holding `direction` at 60 fps, from rest. */
  function pulsesOver(seconds: number, direction: MenuDirection): number {
    let state: IMenuRepeatState = IDLE_MENU_REPEAT;
    let pulses: number = 0;
    for (let time = 0; time < seconds; time += 1 / 60) {
      const step = stepMenuRepeat(state, direction, true, 1 / 60);
      state = step.state;
      pulses += step.pulse ? 1 : 0;
    }
    return pulses;
  }

  test("a push pulses once, then repeats after the delay at the interval", () => {
    expect(pulsesOver(MENU_REPEAT_DELAY_SECONDS - 0.05, "down")).toBe(1);
    const second = 1;
    const expected = 1 + Math.floor((second - MENU_REPEAT_DELAY_SECONDS) / MENU_REPEAT_INTERVAL_SECONDS) + 1;
    expect(Math.abs(pulsesOver(second, "down") - expected)).toBeLessThanOrEqual(1);
  });

  test("a new direction pulses at once; letting go resets", () => {
    const down = stepMenuRepeat(IDLE_MENU_REPEAT, "down", true, 1 / 60);
    expect(down.pulse).toBe("down");
    expect(stepMenuRepeat(down.state, "left", true, 1 / 60).pulse).toBe("left");
    expect(stepMenuRepeat(down.state, null, true, 1 / 60)).toEqual({ state: IDLE_MENU_REPEAT, pulse: null });
  });

  test("outside a menu nothing pulses, and a direction carried in never repeats", () => {
    const outside = stepMenuRepeat(IDLE_MENU_REPEAT, "up", false, 1 / 60);
    expect(outside.pulse).toBeNull();
    let state = outside.state;
    for (let frame = 0; frame < 120; frame += 1) {
      const step = stepMenuRepeat(state, "up", true, 1 / 60);
      expect(step.pulse).toBeNull();
      state = step.state;
    }
  });
});
