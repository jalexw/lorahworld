import { describe, expect, test } from "bun:test";
import { createMoteSample, sampleMote } from "./status-mote-motion";
import type { MoteMotion } from "./status-effect-visuals";

const BODY = { height: 1.8, radius: 0.4 };
const MOTIONS: readonly MoteMotion[] = ["orbit", "rise", "fall", "swirl_feet"];

describe("status mote motion", () => {
  test("every motion keeps its motes round the body, from the feet to just over the head", () => {
    for (const motion of MOTIONS) {
      for (let t = 0; t < 4; t += 0.13) {
        for (let index = 0; index < 5; index++) {
          const mote = sampleMote(motion, index, 5, t, 0.7, BODY);
          expect(Math.hypot(mote.x, mote.z), motion).toBeLessThanOrEqual(BODY.radius * 1.5 + 1e-9);
          expect(mote.y, motion).toBeGreaterThanOrEqual(0);
          expect(mote.y, motion).toBeLessThanOrEqual(BODY.height + 0.4);
          expect(mote.scale, motion).toBeGreaterThanOrEqual(0);
          expect(mote.scale, motion).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test("streaks race round the feet; rising motes climb and falling ones drop", () => {
    const feet = sampleMote("swirl_feet", 0, 4, 1, 1.5, BODY);
    expect(feet.y).toBeLessThan(0.3);
    const lowRise = sampleMote("rise", 0, 1, 0.1, 1, BODY).y;
    const highRise = sampleMote("rise", 0, 1, 0.8, 1, BODY).y;
    expect(highRise).toBeGreaterThan(lowRise);
    const highFall = sampleMote("fall", 0, 1, 0.1, 1, BODY).y;
    const lowFall = sampleMote("fall", 0, 1, 0.8, 1, BODY).y;
    expect(lowFall).toBeLessThan(highFall);
  });

  test("motes of a swarm are spread apart, and a sample is written in place", () => {
    const out = createMoteSample();
    const first = { ...sampleMote("orbit", 0, 4, 0, 0.5, BODY, out) };
    const second = sampleMote("orbit", 2, 4, 0, 0.5, BODY, out);
    expect(second).toBe(out);
    expect(Math.hypot(first.x - second.x, first.z - second.z)).toBeGreaterThan(BODY.radius);
  });
});
