import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { getMoonIllumination } from "@lorahworld/common/Atmosphere";
import { getMoonDirection, getSunDirection, type Vec3 } from "../celestial-sphere";
import { MOON_GLOW_RINGS } from "@/game/world/textures/moon-sprite";
import {
  MOON_DISC_ANGULAR_SIZE,
  MOON_GLOW_ANGULAR_SIZE,
  getMoonDarkSideCover,
  getMoonGlowOpacity,
  getMoonSurfaceLitShare,
  getMoonTint,
  writeMoonDiscFrame,
  writeSunInMoonDiscFrame,
} from "./moon-shading";

/** The sun in the moon's disc frame at a time of day and point in the moon's cycle. */
function sunOnDisc(phase: number, moon_cycle_phase: number): { sun: Vec3; right: Vector3; moon: Vector3 } {
  const moon = new Vector3(...getMoonDirection(phase, moon_cycle_phase));
  const right = new Vector3();
  const up = new Vector3();
  const toward = new Vector3();
  writeMoonDiscFrame(moon, right, up, toward);
  const local = writeSunInMoonDiscFrame(new Vector3(...getSunDirection(phase)), right, up, toward, new Vector3());
  return { sun: [local.x, local.y, local.z], right, moon };
}

/** The lit share of each half of the disc (left, right), over its 16×16 texel centres. */
function litHalves(sun: Vec3): { left: number; right: number; whole: number } {
  let left = 0;
  let right = 0;
  let cells = 0;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const u = ((x + 0.5) / 16) * 2 - 1;
      const v = ((y + 0.5) / 16) * 2 - 1;
      if (u * u + v * v >= 1) {
        continue;
      }
      cells++;
      const lit = getMoonSurfaceLitShare(u, v, sun);
      if (u < 0) {
        left += lit;
      } else {
        right += lit;
      }
    }
  }
  return { left: (2 * left) / cells, right: (2 * right) / cells, whole: (left + right) / cells };
}

describe("the moon's disc frame", () => {
  test("is orthonormal and faces the viewer", () => {
    const moon = new Vector3(0.3, 0.6, -0.5).normalize();
    const right = new Vector3();
    const up = new Vector3();
    const toward = new Vector3();
    writeMoonDiscFrame(moon, right, up, toward);
    expect(toward.dot(moon)).toBeCloseTo(-1);
    expect(right.length()).toBeCloseTo(1);
    expect(up.length()).toBeCloseTo(1);
    expect(right.dot(up)).toBeCloseTo(0);
    expect(right.dot(toward)).toBeCloseTo(0);
    expect(up.y).toBeGreaterThan(0);
    expect(right.y).toBeCloseTo(0);
  });

  test("puts west on the right of a moon in the south (a viewer facing south has west on their right)", () => {
    const { right } = sunOnDisc(0.75, 0.5); // a full moon at midnight, due south
    expect(right.x).toBeCloseTo(-1);
  });
});

describe("the terminator", () => {
  test("a waxing moon at dusk is lit on its sunward (right, western) side", () => {
    // First quarter at sunset: the moon high in the south, the sun setting in the west
    const { sun, moon } = sunOnDisc(0.5, 0.25);
    expect(moon.y).toBeGreaterThan(0.5);
    const halves = litHalves(sun);
    expect(halves.right).toBeGreaterThan(0.9);
    expect(halves.left).toBeLessThan(0.1);
  });

  test("a waning moon at dawn is lit on its other (left, eastern) side", () => {
    const { sun } = sunOnDisc(0, 0.75);
    const halves = litHalves(sun);
    expect(halves.left).toBeGreaterThan(0.9);
    expect(halves.right).toBeLessThan(0.1);
  });

  test("a full moon is lit whole and a new moon not at all", () => {
    expect(litHalves(sunOnDisc(0.75, 0.5).sun).whole).toBeGreaterThan(0.99);
    expect(litHalves(sunOnDisc(0.25, 0).sun).whole).toBeLessThan(0.01);
  });

  test("the lit share of the disc follows the moon's illumination through the cycle, at any hour", () => {
    for (const cycle of [0.05, 0.15, 0.3, 0.45, 0.55, 0.7, 0.85, 0.95]) {
      for (const phase of [0, 0.2, 0.5, 0.8]) {
        expect(Math.abs(litHalves(sunOnDisc(phase, cycle).sun).whole - getMoonIllumination(cycle))).toBeLessThan(
          0.07,
        );
      }
    }
  });
});

describe("the moon's look", () => {
  test("the glow's innermost ring lies under the whole disc", () => {
    const innerRadius = (MOON_GLOW_RINGS[0]!.within * MOON_GLOW_ANGULAR_SIZE) / 2;
    // The disc's corner texels are clear, so its edge is its half-width
    expect(innerRadius).toBeGreaterThan(MOON_DISC_ANGULAR_SIZE / 2);
  });

  test("silver overhead, amber on the horizon, red as a blood moon", () => {
    const high = getMoonTint(0.8, 0);
    const low = getMoonTint(0, 0);
    const blood = getMoonTint(0.8, 1);
    expect(high[2]).toBeGreaterThanOrEqual(high[0] - 0.05);
    expect(low[0]).toBeGreaterThan(low[2] + 0.2);
    expect(blood[0]).toBeGreaterThan(blood[1] * 2.5);
    expect(blood[0]).toBeGreaterThan(blood[2] * 2.5);
  });

  test("the glow follows the lit share and waits for the dark", () => {
    expect(getMoonGlowOpacity(1, 0, 0)).toBe(0);
    expect(getMoonGlowOpacity(1, 1, 1)).toBe(0);
    expect(getMoonGlowOpacity(1, 1, 0)).toBeCloseTo(1);
    expect(getMoonGlowOpacity(1, 0.5, 0)).toBeLessThan(getMoonGlowOpacity(1, 1, 0));
  });

  test("the unlit part only covers the stars while they show", () => {
    expect(getMoonDarkSideCover(0)).toBe(0);
    expect(getMoonDarkSideCover(1)).toBe(1);
    expect(getMoonDarkSideCover(0.3)).toBeGreaterThan(0.3);
  });
});
