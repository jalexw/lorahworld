import { describe, expect, test } from "bun:test";
import { physicsSubstepsForTick } from "./step-player-movements";

describe("physicsSubstepsForTick", () => {
  test("at 60 ticks/s every tick is one fixed step", () => {
    for (let tick = 0; tick < 10; tick++) {
      expect(physicsSubstepsForTick(tick, 60)).toBe(1);
    }
  });

  test("at 40 ticks/s the ticks alternate between one and two steps, 60 a second", () => {
    const steps: number[] = Array.from({ length: 40 }, (_, tick) => physicsSubstepsForTick(tick, 40));
    expect(new Set(steps)).toEqual(new Set([1, 2]));
    expect(steps.reduce((sum, n) => sum + n, 0)).toBe(60);
  });
});
