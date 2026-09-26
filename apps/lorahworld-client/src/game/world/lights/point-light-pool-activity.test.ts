import { describe, expect, it } from "bun:test";
import {
  createPointLightPoolActivity,
  pointLightPoolSizeFor,
  stepPointLightPoolActivity,
  type IPointLightPoolActivity,
} from "./point-light-pool-activity";

const SIZES = [0, 1, 4] as const;
const IDLE = 10;

function step(
  activity: IPointLightPoolActivity,
  demand: number,
  litExtent: number,
  delta: number,
): void {
  stepPointLightPoolActivity(activity, demand, litExtent, delta, IDLE, SIZES);
}

describe("sizing the point light pool", () => {
  it("rounds demand up to the next size, capped at the largest", () => {
    expect([0, 1, 2, 3, 4, 9].map((demand) => pointLightPoolSizeFor(demand, SIZES))).toEqual(
      [0, 1, 4, 4, 4, 4],
    );
  });

  it("starts empty and grows the frame a source wants a light", () => {
    const activity = createPointLightPoolActivity();
    expect(activity).toEqual({ size: 0, usable: 0, quiet_seconds: 0 });
    step(activity, 0, 0, 1);
    expect(activity.size).toBe(0);
    step(activity, 1, 0, 1 / 60);
    expect(activity).toEqual({ size: 1, usable: 1, quiet_seconds: 0 });
    step(activity, 3, 1, 1 / 60);
    expect(activity).toEqual({ size: 4, usable: 4, quiet_seconds: 0 });
  });

  it("shrinks only after a quiet spell, once the lights it drops are dark", () => {
    const activity = createPointLightPoolActivity();
    step(activity, 4, 0, 0.1);
    step(activity, 1, 3, 9);
    // Still within the quiet spell: every light may stay lent
    expect(activity).toEqual({ size: 4, usable: 4, quiet_seconds: 9 });
    step(activity, 1, 3, 2);
    // Lights 2-4 stop being lent, but one is still fading in slot 3
    expect(activity.size).toBe(4);
    expect(activity.usable).toBe(1);
    step(activity, 1, 1, 0.1);
    expect(activity).toEqual({ size: 1, usable: 1, quiet_seconds: 0 });
  });

  it("goes back to no lights at all once nothing glows nearby", () => {
    const activity = createPointLightPoolActivity();
    step(activity, 1, 0, 0.1);
    step(activity, 0, 1, 11);
    expect(activity.usable).toBe(0);
    step(activity, 0, 0, 0.1);
    expect(activity.size).toBe(0);
  });

  it("restarts the quiet spell whenever demand fills the pool again", () => {
    const activity = createPointLightPoolActivity();
    step(activity, 4, 0, 0.1);
    step(activity, 1, 4, 8);
    step(activity, 2, 4, 0.1);
    step(activity, 1, 4, 8);
    expect(activity.size).toBe(4);
    expect(activity.usable).toBe(4);
  });
});
