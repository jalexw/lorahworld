import { describe, expect, test } from "bun:test";
import { Color, SRGBColorSpace, Vector3 } from "three";
import { MIDNIGHT_PHASE, NOON_PHASE, SUNSET_PHASE } from "@lorahworld/common/WorldTime";
import { getMoonDirection, getSunDirection, getSunTint } from "../celestial-sphere";
import {
  createSkyLight,
  getSkyLightHorizonFade,
  getSunLightColor,
  liftToMinElevation,
  MIN_LIGHT_ELEVATION_Y,
  MOONLIGHT_INTENSITY,
  resolveSkyLight,
  SKYLESS_LIGHT_DIRECTION,
  SUN_SHADOW_STRENGTH,
  type ISkyLightInputs,
} from "./sky-light";

function inputs(phase: number, overrides: Partial<ISkyLightInputs> = {}): ISkyLightInputs {
  return {
    sun_direction: new Vector3(...getSunDirection(phase)),
    // A full moon, opposite the sun
    moon_direction: new Vector3(...getMoonDirection(phase, 0.5)),
    directional_intensity: 1,
    sun_visibility: 1,
    moon_light: 1,
    blood_moon: false,
    has_sun: true,
    has_moon: true,
    ...overrides,
  };
}

describe("resolveSkyLight", () => {
  test("shines from the sun at noon, white, at the registry's intensity, with shadows", () => {
    const light = resolveSkyLight(inputs(NOON_PHASE), createSkyLight());
    const sun = new Vector3(...getSunDirection(NOON_PHASE));
    expect(light.source).toBe("sun");
    expect(light.direction.angleTo(sun)).toBeLessThan(1e-6);
    expect(light.intensity).toBeCloseTo(1, 6);
    expect(light.color.r).toBeCloseTo(1, 3);
    expect(light.color.g).toBeCloseTo(1, 3);
    expect(light.color.b).toBeCloseTo(1, 3);
    expect(light.shadow_strength).toBeCloseTo(SUN_SHADOW_STRENGTH, 6);
  });

  test("is golden-orange while the sun is low", () => {
    const light = resolveSkyLight(inputs(0.03), createSkyLight());
    expect(light.source).toBe("sun");
    expect(light.color.r).toBeGreaterThan(light.color.g);
    expect(light.color.g).toBeGreaterThan(light.color.b);
  });

  test("cloud washes the low sun's tint out and takes its shadows", () => {
    const light = resolveSkyLight(inputs(0.03, { sun_visibility: 0 }), createSkyLight());
    expect(light.color.r).toBeCloseTo(light.color.b, 3);
    expect(light.shadow_strength).toBe(0);
  });

  test("shines from a full moon at midnight in silver-blue, modest, with faint shadows", () => {
    const light = resolveSkyLight(inputs(MIDNIGHT_PHASE, { directional_intensity: 0.08 }), createSkyLight());
    const moon = new Vector3(...getMoonDirection(MIDNIGHT_PHASE, 0.5));
    expect(light.source).toBe("moon");
    expect(light.direction.angleTo(moon)).toBeLessThan(1e-6);
    expect(light.intensity).toBeCloseTo(MOONLIGHT_INTENSITY, 6);
    expect(light.color.b).toBeGreaterThan(light.color.r);
    expect(light.shadow_strength).toBeGreaterThan(0);
    expect(light.shadow_strength).toBeLessThan(SUN_SHADOW_STRENGTH / 2);
    // The registry's night light goes to the sky instead
    expect(light.sky_scatter).toBeGreaterThan(0);
  });

  test("a blood moon shines deep red", () => {
    const light = resolveSkyLight(inputs(MIDNIGHT_PHASE, { blood_moon: true }), createSkyLight());
    expect(light.color.r).toBeGreaterThan(light.color.g * 2);
    expect(light.color.r).toBeGreaterThan(light.color.b * 2);
  });

  test("a moonless night has no directional light and no shadows, keeping its last direction", () => {
    const light = resolveSkyLight(inputs(NOON_PHASE), createSkyLight());
    const before = light.direction.clone();
    resolveSkyLight(inputs(MIDNIGHT_PHASE, { moon_light: 0, directional_intensity: 0.08 }), light);
    expect(light.intensity).toBe(0);
    expect(light.shadow_strength).toBe(0);
    expect(light.source).toBe("none");
    expect(light.direction.equals(before)).toBe(true);
  });

  test("dim light casts no shadows", () => {
    const light = resolveSkyLight(inputs(NOON_PHASE, { directional_intensity: 0.03 }), createSkyLight());
    expect(light.shadow_strength).toBe(0);
  });

  test("a world without a sky keeps the old fixed light, without shadows", () => {
    const light = resolveSkyLight(
      inputs(NOON_PHASE, { has_sun: false, has_moon: false, directional_intensity: 0.12 }),
      createSkyLight(),
    );
    expect(light.direction.equals(SKYLESS_LIGHT_DIRECTION)).toBe(true);
    expect(light.intensity).toBeCloseTo(0.12, 6);
    expect(light.shadow_strength).toBe(0);
  });

  test("never shines from below the horizon, through any day and moon", () => {
    const light = createSkyLight();
    for (let moon = 0; moon < 1; moon += 0.125) {
      for (let phase = 0; phase < 1; phase += 1 / 240) {
        resolveSkyLight(
          inputs(phase, { moon_direction: new Vector3(...getMoonDirection(phase, moon)) }),
          light,
        );
        expect(light.direction.y).toBeGreaterThanOrEqual(MIN_LIGHT_ELEVATION_Y - 1e-9);
        expect(light.direction.length()).toBeCloseTo(1, 6);
      }
    }
  });

  test("crossfades smoothly through dusk: no lit frame jumps the light round", () => {
    const light = createSkyLight();
    const previous = new Vector3();
    let previousLit = false;
    for (let phase = 0.4; phase < 0.6; phase += 1 / 4000) {
      resolveSkyLight(inputs(phase, { directional_intensity: phase < SUNSET_PHASE ? 1 : 0.3 }), light);
      if (previousLit && light.intensity > 0.02) {
        expect(light.direction.angleTo(previous)).toBeLessThan(0.05);
      }
      previous.copy(light.direction);
      previousLit = light.intensity > 0.02;
    }
  });
});

describe("sky light helpers", () => {
  test("the sun's light takes its sprite's tint at every height", () => {
    for (const height of [-0.1, 0, 0.1, 0.25, 0.5, 0.8]) {
      const tint = getSunTint(height);
      const expected = new Color().setRGB(tint[0], tint[1], tint[2], SRGBColorSpace);
      const color = getSunLightColor(height, 1, new Color());
      expect(color.r).toBeCloseTo(expected.r, 9);
      expect(color.g).toBeCloseTo(expected.g, 9);
      expect(color.b).toBeCloseTo(expected.b, 9);
    }
  });

  test("the horizon fade is 0 below the horizon and 1 a little above it", () => {
    expect(getSkyLightHorizonFade(-0.2)).toBe(0);
    expect(getSkyLightHorizonFade(0.5)).toBe(1);
    expect(getSkyLightHorizonFade(0.05)).toBeGreaterThan(0);
    expect(getSkyLightHorizonFade(0.05)).toBeLessThan(1);
  });

  test("lifting keeps the compass heading and reaches the minimum elevation", () => {
    const lifted = liftToMinElevation(new Vector3(0, -0.5, -1).normalize(), new Vector3());
    expect(lifted.y).toBeCloseTo(MIN_LIGHT_ELEVATION_Y, 9);
    expect(lifted.x).toBeCloseTo(0, 9);
    expect(lifted.z).toBeLessThan(0);
    expect(lifted.length()).toBeCloseTo(1, 9);
    const high = liftToMinElevation(new Vector3(0, 1, 0), new Vector3());
    expect(high.y).toBe(1);
  });
});
