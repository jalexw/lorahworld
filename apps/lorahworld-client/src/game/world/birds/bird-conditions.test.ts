import { describe, expect, it } from "bun:test";
import { getDaylightFactor } from "@lorahworld/common/WorldTime";
import { resolveBirdConditions, type TBirdConditionsInput } from "./bird-conditions";

function at(phase: number, overrides: Partial<TBirdConditionsInput> = {}): TBirdConditionsInput {
  return {
    has_world_clock: true,
    atmosphere: "overworld",
    weather: "clear",
    daylight: getDaylightFactor(phase),
    phase,
    underwater: false,
    ...overrides,
  };
}

describe("resolveBirdConditions", () => {
  it("birds by day, bats by night, neither at full strength at once", () => {
    const noon = resolveBirdConditions(at(0.25));
    expect(noon.day).toBe(1);
    expect(noon.night).toBe(0);
    const midnight = resolveBirdConditions(at(0.75));
    expect(midnight.day).toBe(0);
    expect(midnight.night).toBe(1);
    for (let phase = 0; phase < 1; phase += 0.01) {
      const conditions = resolveBirdConditions(at(phase));
      expect(conditions.day + conditions.night).toBeLessThanOrEqual(1.0001);
    }
  });

  it("fewer birds in fog, none in rain or a storm", () => {
    const clear = resolveBirdConditions(at(0.25)).day;
    expect(resolveBirdConditions(at(0.25, { weather: "fog" })).day).toBeLessThan(clear / 2);
    expect(resolveBirdConditions(at(0.25, { weather: "fog" })).day).toBeGreaterThan(0);
    expect(resolveBirdConditions(at(0.25, { weather: "rain" })).day).toBe(0);
    expect(resolveBirdConditions(at(0.25, { weather: "storm" })).day).toBe(0);
    expect(resolveBirdConditions(at(0.75, { weather: "storm" })).night).toBe(0);
  });

  it("the roosting pull rises through the evening and is gone by morning", () => {
    expect(resolveBirdConditions(at(0.25)).roost).toBe(0);
    expect(resolveBirdConditions(at(0.47)).roost).toBe(1);
    expect(resolveBirdConditions(at(0.05)).roost).toBe(0);
    expect(resolveBirdConditions(at(0.41)).roost).toBeGreaterThan(0);
    expect(resolveBirdConditions(at(0.41)).roost).toBeLessThan(1);
  });

  it("underground there are always bats and never birds; under water nothing shows", () => {
    const cavern = resolveBirdConditions(at(0.25, { atmosphere: "cavern" }));
    expect(cavern.cavern).toBe(true);
    expect(cavern.day).toBe(0);
    expect(cavern.night).toBe(1);
    expect(resolveBirdConditions(at(0.25, { underwater: true })).hidden).toBe(true);
    expect(resolveBirdConditions(at(0.25, { has_world_clock: false })).hidden).toBe(true);
    expect(resolveBirdConditions(at(0.25)).hidden).toBe(false);
  });
});
