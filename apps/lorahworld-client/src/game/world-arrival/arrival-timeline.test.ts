import { describe, expect, test } from "bun:test";
import {
  ARRIVAL_CAMERA_DELAY_SECONDS,
  ARRIVAL_CAMERA_SECONDS,
  ARRIVAL_HUD_REVEAL_SECONDS,
  ARRIVAL_RUSH_RATE,
  ARRIVAL_SECONDS,
  arrivalSeconds,
  resolveArrivalLook,
} from "./arrival-timeline";

describe("arrivalSeconds", () => {
  test("counts real time from the start, never before it", () => {
    const clock = { started_at_ms: 1000, rushed_at_ms: null };
    expect(arrivalSeconds(clock, 1000)).toBe(0);
    expect(arrivalSeconds(clock, 2500)).toBe(1.5);
    expect(arrivalSeconds(clock, 500)).toBe(0);
  });

  test("runs at the rush rate once rushed", () => {
    const clock = { started_at_ms: 0, rushed_at_ms: 500 };
    expect(arrivalSeconds(clock, 500)).toBe(0.5);
    expect(arrivalSeconds(clock, 700)).toBeCloseTo(0.5 + 0.2 * ARRIVAL_RUSH_RATE);
  });

  // Rushed half a second in, the rest is over in a fraction of a second
  test("a rushed arrival ends quickly", () => {
    const clock = { started_at_ms: 0, rushed_at_ms: 500 };
    const left_ms: number = ((ARRIVAL_SECONDS - 0.5) / ARRIVAL_RUSH_RATE) * 1000;
    expect(resolveArrivalLook(arrivalSeconds(clock, 500 + left_ms)).done).toBe(true);
    expect(left_ms).toBeLessThan(500);
  });
});

describe("resolveArrivalLook", () => {
  test("starts from the high shot, in the mist, behind the iris, without the HUD", () => {
    const look = resolveArrivalLook(0);
    expect(look.camera).toBe(0);
    expect(look.mist).toBe(1);
    expect(look.iris).toBe(0);
    expect(look.hud).toBe(false);
    expect(look.done).toBe(false);
  });

  test("the camera holds a moment, then comes down over its duration", () => {
    expect(resolveArrivalLook(ARRIVAL_CAMERA_DELAY_SECONDS).camera).toBe(0);
    expect(resolveArrivalLook(ARRIVAL_CAMERA_DELAY_SECONDS + ARRIVAL_CAMERA_SECONDS / 2).camera).toBeCloseTo(0.5);
    expect(resolveArrivalLook(ARRIVAL_CAMERA_DELAY_SECONDS + ARRIVAL_CAMERA_SECONDS).camera).toBe(1);
  });

  test("every curve moves one way only", () => {
    let previous = resolveArrivalLook(0);
    for (let seconds = 0.05; seconds <= ARRIVAL_SECONDS + 0.5; seconds += 0.05) {
      const look = resolveArrivalLook(seconds);
      expect(look.camera).toBeGreaterThanOrEqual(previous.camera);
      expect(look.mist).toBeLessThanOrEqual(previous.mist);
      expect(look.iris).toBeGreaterThanOrEqual(previous.iris);
      previous = look;
    }
  });

  test("the HUD comes in near the end, and everything is settled at the end", () => {
    expect(resolveArrivalLook(ARRIVAL_HUD_REVEAL_SECONDS - 0.01).hud).toBe(false);
    expect(resolveArrivalLook(ARRIVAL_HUD_REVEAL_SECONDS).hud).toBe(true);
    const end = resolveArrivalLook(ARRIVAL_SECONDS);
    expect(end).toEqual({ camera: 1, mist: 0, iris: 1, hud: true, done: true });
  });

  test("with reduced motion the camera is already down; the fades still run", () => {
    const look = resolveArrivalLook(0.5, true);
    expect(look.camera).toBe(1);
    expect(look.mist).toBeGreaterThan(0);
    expect(look.iris).toBeLessThan(1);
  });
});
