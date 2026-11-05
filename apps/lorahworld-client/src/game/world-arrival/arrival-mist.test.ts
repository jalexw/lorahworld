import { describe, expect, test } from "bun:test";
import {
  ARRIVAL_MIST_FOG_FAR,
  ARRIVAL_MIST_FOG_NEAR,
  ARRIVAL_MIST_HAZE,
  applyArrivalMist,
  type TArrivalMistFrame,
} from "./arrival-mist";

const clearDay = (): TArrivalMistFrame => ({ fog_near: 160, fog_far: 300, haze: 0 });

describe("applyArrivalMist", () => {
  test("no mist leaves the frame alone", () => {
    const frame = clearDay();
    applyArrivalMist(frame, 0);
    expect(frame).toEqual(clearDay());
  });

  test("at its thickest it draws the fog in round the camera and washes the sky", () => {
    const frame = clearDay();
    applyArrivalMist(frame, 1);
    expect(frame).toEqual({ fog_near: ARRIVAL_MIST_FOG_NEAR, fog_far: ARRIVAL_MIST_FOG_FAR, haze: ARRIVAL_MIST_HAZE });
  });

  test("lifting, it hands back to the world's fog", () => {
    const frame = clearDay();
    applyArrivalMist(frame, 0.5);
    expect(frame.fog_far).toBeCloseTo((300 + ARRIVAL_MIST_FOG_FAR) / 2);
    expect(frame.haze).toBeCloseTo(ARRIVAL_MIST_HAZE / 2);
  });

  test("never pushes a closer fog out, nor thins a heavier haze", () => {
    const underwater: TArrivalMistFrame = { fog_near: 0.5, fog_far: 9, haze: 1 };
    applyArrivalMist(underwater, 1);
    expect(underwater).toEqual({ fog_near: 0.5, fog_far: 9, haze: 1 });
  });
});
