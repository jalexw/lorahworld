import { describe, expect, it } from "bun:test";
import {
  createBeeFlightSample,
  sampleBeeFlight,
  BEE_MAX_PITCH,
  type IBeeFlightSample,
} from "./bee-flight";
import { writeBeeFlowerHead, writeBeeHiveCentre, type IBeePoint } from "./bee-flight-paths";
import { beeTripAt, beeTripStartTime, type IBeeFlightPlan } from "./bee-trip";

const MEADOW: IBeeFlightPlan = {
  hive: [0, 4, 0],
  flowers: [
    [3, 1, 2],
    [-2, 1, 4],
    [5, 2, -5],
  ],
};
const BARREN: IBeeFlightPlan = { hive: [10, 3, -7], flowers: [] };

const at = (plan: IBeeFlightPlan, bee: number, time: number): IBeeFlightSample =>
  sampleBeeFlight(plan, bee, time, createBeeFlightSample());

const distance = (a: IBeePoint, b: IBeePoint): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const HIVE: IBeePoint = writeBeeHiveCentre(MEADOW.hive, { x: 0, y: 0, z: 0 });

/** Clock times of the boundaries of one trip of a bee. */
function tripMoments(plan: IBeeFlightPlan, bee: number, trip: number) {
  const start: number = beeTripStartTime(plan, bee, trip);
  const t = beeTripAt(plan, bee, start + 1e-6);
  const emerges: number = start + t.inside_seconds;
  return {
    trip: t,
    start,
    emerges,
    arrives: emerges + t.flight_seconds,
    leaves: emerges + t.flight_seconds + t.hover_seconds,
    home: start + t.period,
  };
}

describe("bee flight", () => {
  it("is the same for the same bee at the same moment", () => {
    for (const time of [0, 3.3, 71.25, 1000.01]) {
      expect(at(MEADOW, 4, time)).toEqual(at(MEADOW, 4, time));
    }
  });

  it("hides a bee while it is inside its hive", () => {
    const { start, emerges } = tripMoments(MEADOW, 1, 7);
    expect(at(MEADOW, 1, (start + emerges) / 2).visible).toBe(false);
    expect(at(MEADOW, 1, emerges + 0.01).visible).toBe(true);
  });

  it("leaves from the hive, reaches the flower and comes home again", () => {
    for (let bee = 0; bee < 6; bee++) {
      const { trip, emerges, arrives, leaves, home } = tripMoments(MEADOW, bee, 3);
      const head: IBeePoint = writeBeeFlowerHead(trip.flower!, { x: 0, y: 0, z: 0 });
      expect(distance(at(MEADOW, bee, emerges + 1e-6), HIVE)).toBeLessThan(1e-3);
      // At the flower: the head plus at most the buzz
      expect(distance(at(MEADOW, bee, arrives), head)).toBeLessThan(0.1);
      // Hovering: over the head, within its little circles, bob and buzz
      expect(distance(at(MEADOW, bee, (arrives + leaves) / 2), head)).toBeLessThan(0.25);
      expect(distance(at(MEADOW, bee, home - 1e-6), HIVE)).toBeLessThan(1e-3);
    }
  });

  it("flies above the straight line between hive and flower", () => {
    for (let bee = 0; bee < 6; bee++) {
      const { trip, emerges, arrives } = tripMoments(MEADOW, bee, 5);
      const head: IBeePoint = writeBeeFlowerHead(trip.flower!, { x: 0, y: 0, z: 0 });
      const middle = at(MEADOW, bee, (emerges + arrives) / 2);
      expect(middle.y).toBeGreaterThan((HIVE.y + head.y) / 2);
    }
  });

  it("faces the way it flies", () => {
    const { trip, emerges, arrives } = tripMoments(MEADOW, 2, 9);
    const head: IBeePoint = writeBeeFlowerHead(trip.flower!, { x: 0, y: 0, z: 0 });
    const bee = at(MEADOW, 2, (emerges + arrives) / 2);
    const facing: number =
      Math.sin(bee.yaw) * (head.x - HIVE.x) + Math.cos(bee.yaw) * (head.z - HIVE.z);
    expect(facing).toBeGreaterThan(0);
    expect(Math.abs(bee.pitch)).toBeLessThanOrEqual(BEE_MAX_PITCH);
  });

  it("never jumps between frames while out of the hive", () => {
    for (let bee = 0; bee < 6; bee++) {
      let previous: IBeeFlightSample | null = null;
      for (let t = 40; t < 70; t += 1 / 60) {
        const sample = at(MEADOW, bee, t);
        if (sample.visible && previous?.visible) {
          expect(distance(sample, previous)).toBeLessThan(0.15);
        }
        previous = sample;
      }
    }
  });

  it("keeps a hive's bees apart", () => {
    const positions = new Set<string>();
    for (let bee = 0; bee < 6; bee++) {
      const { x, y, z } = at(MEADOW, bee, 20);
      positions.add([x, y, z].map((v) => v.toFixed(2)).join(","));
    }
    expect(positions.size).toBeGreaterThan(4);
  });

  it("loops within a metre and a half of a hive with no flowers near", () => {
    const hive: IBeePoint = writeBeeHiveCentre(BARREN.hive, { x: 0, y: 0, z: 0 });
    let farthest = 0;
    for (let bee = 0; bee < 6; bee++) {
      for (let t = 0; t < 60; t += 0.05) {
        const sample = at(BARREN, bee, t);
        if (sample.visible) {
          const d: number = distance(sample, hive);
          expect(d).toBeLessThanOrEqual(1.5);
          farthest = Math.max(farthest, d);
        }
      }
    }
    expect(farthest).toBeGreaterThan(0.7);
  });
});
