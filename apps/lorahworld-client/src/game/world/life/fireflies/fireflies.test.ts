import { describe, expect, it } from "bun:test";
import type { TerrainType } from "@lorahworld/common/Terrain";
import { fireflyStrength, type TFireflyConditions } from "./firefly-conditions";
import {
  evaluateFireflyCell,
  fireflyCellDensity,
  FIREFLY_DENSITY,
  FIREFLY_HOVER_OVER_GROUND,
  FIREFLY_NEAR_WATER_BOOST,
  type IFireflySamplers,
} from "./firefly-field";
import { createFireflySample, fireflyBlink, FIREFLY_DIM_GLOW, sampleFirefly } from "./firefly-flight";

const NIGHT: TFireflyConditions = {
  atmosphere: "overworld",
  underwater: false,
  daylight: 0,
  precipitation: 0,
  snow: 0,
};

describe("firefly conditions", () => {
  it("brings them out at dusk and keeps them through the night", () => {
    expect(fireflyStrength({ ...NIGHT, daylight: 1 })).toBe(0);
    expect(fireflyStrength({ ...NIGHT, daylight: 0.4 })).toBe(0);
    const dusk: number = fireflyStrength({ ...NIGHT, daylight: 0.25 });
    expect(dusk).toBeGreaterThan(0);
    expect(dusk).toBeLessThan(1);
    expect(fireflyStrength(NIGHT)).toBe(1);
  });

  it("brings them out under the fair skies' open sky too", () => {
    expect(fireflyStrength({ ...NIGHT, atmosphere: "fair" })).toBe(1);
  });

  it("puts them out in rain, snow, under water and in a cavern", () => {
    expect(fireflyStrength({ ...NIGHT, precipitation: 1 })).toBe(0);
    expect(fireflyStrength({ ...NIGHT, precipitation: 1.6 })).toBe(0);
    expect(fireflyStrength({ ...NIGHT, snow: 1 })).toBe(0);
    expect(fireflyStrength({ ...NIGHT, underwater: true })).toBe(0);
    expect(fireflyStrength({ ...NIGHT, atmosphere: "cavern" })).toBe(0);
  });
});

/** Ground of one material everywhere at height 2, with water east of x = `shore`. */
function samplersOf(surface: TerrainType | null, shore: number = Infinity): IFireflySamplers {
  return {
    height: () => 2,
    water: (x) => (x > shore ? 2.5 : null),
    surface: () => surface,
  };
}

describe("firefly field", () => {
  it("puts fireflies on grass, not on sand, snow or stone", () => {
    expect(fireflyCellDensity(2, 2, samplersOf("GRASS"))).toBeCloseTo(FIREFLY_DENSITY);
    for (const ground of ["SAND", "SNOW", "STONE", "DIRT", "GRAVEL"] as const) {
      expect(fireflyCellDensity(2, 2, samplersOf(ground))).toBe(0);
    }
  });

  it("has many more near water, and a few out over its edge", () => {
    expect(fireflyCellDensity(2, 2, samplersOf("GRASS", 5))).toBeCloseTo(
      FIREFLY_DENSITY * FIREFLY_NEAR_WATER_BOOST,
    );
    const over: number = fireflyCellDensity(8, 2, samplersOf("GRASS", 5))!;
    expect(over).toBeGreaterThan(0);
    expect(over).toBeLessThan(FIREFLY_DENSITY);
    // Open water far from any shore has none
    expect(fireflyCellDensity(80, 2, samplersOf("GRASS", 5))).toBe(0);
  });

  it("counts a flat sea tile as water too", () => {
    const terraced: IFireflySamplers = {
      height: () => 2,
      water: () => null,
      surface: (x) => (x > 5 ? "OCEAN" : "GRASS"),
    };
    expect(fireflyCellDensity(2, 2, terraced)).toBeCloseTo(FIREFLY_DENSITY * FIREFLY_NEAR_WATER_BOOST);
    expect(fireflyCellDensity(7, 2, terraced)! / FIREFLY_DENSITY).toBeLessThan(1);
  });

  it("cannot tell a cell before its ground is loaded", () => {
    expect(evaluateFireflyCell(0, 0, samplersOf(null), 1)).toBeUndefined();
  });

  it("gives a cell's fireflies the same homes every time, hovering over the ground", () => {
    let total = 0;
    for (let cx = 0; cx < 20; cx++) {
      const first = evaluateFireflyCell(cx, 3, samplersOf("GRASS"), 7);
      expect(evaluateFireflyCell(cx, 3, samplersOf("GRASS"), 7)).toEqual(first);
      for (const anchor of first ?? []) {
        total++;
        expect(anchor.x).toBeGreaterThanOrEqual(cx * 4);
        expect(anchor.x).toBeLessThan(cx * 4 + 4);
        expect(anchor.y - 2).toBeGreaterThanOrEqual(FIREFLY_HOVER_OVER_GROUND[0]);
        expect(anchor.y - 2).toBeLessThanOrEqual(FIREFLY_HOVER_OVER_GROUND[1]);
      }
    }
    // About the density's worth per cell
    expect(total).toBeGreaterThan(20 * FIREFLY_DENSITY * 0.4);
    expect(total).toBeLessThan(20 * FIREFLY_DENSITY * 2);
  });

  it("rolls different fireflies in another world", () => {
    const a = JSON.stringify([0, 1, 2, 3, 4, 5].map((cx) => evaluateFireflyCell(cx, 0, samplersOf("GRASS"), 1)));
    const b = JSON.stringify([0, 1, 2, 3, 4, 5].map((cx) => evaluateFireflyCell(cx, 0, samplersOf("GRASS"), 2)));
    expect(a).not.toBe(b);
  });
});

describe("firefly flight", () => {
  const anchor = [0, 1, 2, 3, 4, 5, 6, 7]
    .flatMap((cx) => evaluateFireflyCell(cx, 1, samplersOf("GRASS"), 3) ?? [])[0]!;

  it("wanders round its home without drifting away", () => {
    const sample = createFireflySample();
    for (let t = 0; t < 600; t += 7.3) {
      sampleFirefly(anchor, t, sample);
      expect(Math.hypot(sample.x - anchor.x, sample.z - anchor.z)).toBeLessThanOrEqual(anchor.wander * 1.5);
      expect(Math.abs(sample.y - anchor.y)).toBeLessThanOrEqual(0.31);
    }
  });

  it("moves smoothly from frame to frame", () => {
    const a = sampleFirefly(anchor, 10, createFireflySample());
    const b = sampleFirefly(anchor, 10 + 1 / 60, createFireflySample());
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.05);
  });

  it("flashes on its beat and glows dimly between", () => {
    const glows: number[] = [];
    for (let t = 0; t < 4; t += 0.02) {
      glows.push(fireflyBlink(t, 4, 0));
    }
    expect(Math.max(...glows)).toBeCloseTo(1, 1);
    expect(Math.min(...glows)).toBeCloseTo(FIREFLY_DIM_GLOW);
    // Two fireflies on different phases are not in step
    expect(fireflyBlink(0.3, 4, 0)).not.toBeCloseTo(fireflyBlink(0.3, 4, 0.5));
  });
});
