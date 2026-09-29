import { describe, expect, it } from "bun:test";
import {
  beeFlightSeconds,
  beeTripAt,
  beeTripStartTime,
  BEE_MAX_FLIGHT_SECONDS,
  BEE_MIN_FLIGHT_SECONDS,
  BEE_TRIP_SECONDS,
  type BeeTripPhase,
  type IBeeFlightPlan,
} from "./bee-trip";

const MEADOW: IBeeFlightPlan = {
  hive: [0, 4, 0],
  flowers: [
    [3, 1, 2],
    [-2, 1, 4],
    [5, 2, -5],
  ],
};
const BARREN: IBeeFlightPlan = { hive: [10, 3, -7], flowers: [] };

/** The phases a bee passes through over one trip, sampled finely. */
function phasesOfTrip(plan: IBeeFlightPlan, bee_index: number, trip: number): BeeTripPhase[] {
  const start: number = beeTripStartTime(plan, bee_index, trip);
  const { period } = beeTripAt(plan, bee_index, start + 1e-6);
  const phases: BeeTripPhase[] = [];
  for (let t = start + 1e-6; t < start + period - 1e-6; t += 0.01) {
    const { phase } = beeTripAt(plan, bee_index, t);
    if (phases[phases.length - 1] !== phase) {
      phases.push(phase);
    }
  }
  return phases;
}

describe("bee trips", () => {
  it("are the same for the same bee at the same moment", () => {
    expect(beeTripAt(MEADOW, 2, 123.4)).toEqual(beeTripAt(MEADOW, 2, 123.4));
  });

  it("go out to a flower, hover, and come home", () => {
    for (let bee = 0; bee < 6; bee++) {
      for (let trip = 0; trip < 5; trip++) {
        expect(phasesOfTrip(MEADOW, bee, trip)).toEqual(["inside", "outbound", "hover", "inbound"]);
      }
    }
  });

  it("loop round the hive when no flower is in reach", () => {
    expect(phasesOfTrip(BARREN, 0, 3)).toEqual(["inside", "orbit"]);
    const trip = beeTripAt(BARREN, 1, 50);
    expect(trip.flower).toBeNull();
  });

  it("fit every part into the bee's own trip length", () => {
    for (let bee = 0; bee < 6; bee++) {
      const trip = beeTripAt(MEADOW, bee, 77 + bee);
      expect(trip.period).toBeGreaterThanOrEqual(BEE_TRIP_SECONDS * 0.85);
      expect(trip.period).toBeLessThanOrEqual(BEE_TRIP_SECONDS * 1.15);
      expect(trip.hover_seconds).toBeGreaterThan(1);
      expect(trip.inside_seconds + 2 * trip.flight_seconds + trip.hover_seconds).toBeCloseTo(
        trip.period,
        9,
      );
    }
  });

  it("begin when the timetable says", () => {
    const start: number = beeTripStartTime(MEADOW, 3, 12);
    const trip = beeTripAt(MEADOW, 3, start + 1e-4);
    expect(trip.trip).toBe(12);
    expect(trip.seconds).toBeCloseTo(1e-4, 6);
    expect(beeTripAt(MEADOW, 3, start - 1e-4).trip).toBe(11);
  });

  it("visit only the flowers in reach, and not always the same one", () => {
    const visited = new Set<string>();
    for (let trip = 0; trip < 40; trip++) {
      const start: number = beeTripStartTime(MEADOW, 0, trip);
      const { flower } = beeTripAt(MEADOW, 0, start + 0.01);
      expect(MEADOW.flowers).toContainEqual(flower!);
      visited.add(flower!.join(","));
    }
    expect(visited.size).toBe(MEADOW.flowers.length);
  });

  it("stagger a hive's bees so they leave one after another", () => {
    const leaving = new Set<number>();
    for (let bee = 0; bee < 6; bee++) {
      leaving.add(Math.round(beeTripStartTime(MEADOW, bee, 0) * 10));
    }
    expect(leaving.size).toBe(6);
  });

  it("time a leg by its length, within bounds", () => {
    expect(beeFlightSeconds([0, 0, 0], [1, 0, 0])).toBe(BEE_MIN_FLIGHT_SECONDS);
    expect(beeFlightSeconds([0, 0, 0], [40, 0, 0])).toBe(BEE_MAX_FLIGHT_SECONDS);
    const mid: number = beeFlightSeconds([0, 4, 0], [4, 1, 0]);
    expect(mid).toBeGreaterThan(BEE_MIN_FLIGHT_SECONDS);
    expect(mid).toBeLessThan(BEE_MAX_FLIGHT_SECONDS);
  });
});
