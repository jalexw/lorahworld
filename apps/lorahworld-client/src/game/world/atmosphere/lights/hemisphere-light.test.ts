import { describe, expect, test } from "bun:test";
import { Color, SRGBColorSpace } from "three";
import {
  createHemisphereLight,
  DEFAULT_GROUND_BOUNCE,
  getGroundBounce,
  groundBounceColor,
  HEMISPHERE_GAIN,
  hemisphereIrradiance,
  LIGHTNING_FLASH_AMBIENT,
  luminanceOf,
  resolveHemisphereLight,
  type IHemisphereLightInputs,
} from "./hemisphere-light";

const DAY_ZENITH = new Color().setRGB(0.24, 0.48, 0.84, SRGBColorSpace);
const DAY_HORIZON = new Color().setRGB(0.53, 0.81, 0.92, SRGBColorSpace);
const NIGHT_ZENITH = new Color().setRGB(0.004, 0.008, 0.035, SRGBColorSpace);
const NIGHT_HORIZON = new Color().setRGB(0.016, 0.024, 0.06, SRGBColorSpace);

function inputs(overrides: Partial<IHemisphereLightInputs> = {}): IHemisphereLightInputs {
  return {
    sky_zenith: DAY_ZENITH,
    sky_horizon: DAY_HORIZON,
    daylight: 1,
    ambient_intensity: 0.8,
    sky_scatter: 0,
    lightning_flash: 0,
    blood_moon_glow: 0,
    ground_color: groundBounceColor(getGroundBounce("GRASS"), new Color()),
    ...overrides,
  };
}

describe("resolveHemisphereLight", () => {
  test("the sky light has unit luminance, a little blue by day and bluer by night", () => {
    const day = resolveHemisphereLight(inputs(), createHemisphereLight());
    const night = resolveHemisphereLight(
      inputs({ sky_zenith: NIGHT_ZENITH, sky_horizon: NIGHT_HORIZON, daylight: 0 }),
      createHemisphereLight(),
    );
    expect(luminanceOf(day.sky_color)).toBeCloseTo(1, 6);
    expect(luminanceOf(night.sky_color)).toBeCloseTo(1, 6);
    expect(day.sky_color.b).toBeGreaterThan(day.sky_color.r);
    const blueness = (c: Color): number => c.b / c.r;
    expect(blueness(night.sky_color)).toBeGreaterThan(blueness(day.sky_color));
  });

  test("tracks the registry's ambient intensity, plus the sky's scatter and the lightning", () => {
    const calm = resolveHemisphereLight(inputs(), createHemisphereLight());
    expect(calm.intensity).toBeCloseTo(0.8 * HEMISPHERE_GAIN, 6);
    const flash = resolveHemisphereLight(
      inputs({ sky_scatter: 0.1, lightning_flash: 1 }),
      createHemisphereLight(),
    );
    expect(flash.intensity).toBeCloseTo(0.8 * HEMISPHERE_GAIN + 0.1 + LIGHTNING_FLASH_AMBIENT, 6);
  });

  test("a blood moon reddens the sky's light", () => {
    const night = inputs({ sky_zenith: NIGHT_ZENITH, sky_horizon: NIGHT_HORIZON, daylight: 0 });
    const plain = resolveHemisphereLight(night, createHemisphereLight());
    const blood = resolveHemisphereLight({ ...night, blood_moon_glow: 1 }, createHemisphereLight());
    expect(blood.sky_color.r / blood.sky_color.b).toBeGreaterThan(plain.sky_color.r / plain.sky_color.b);
  });

  test("faces turned up get the sky, walls less, faces turned down the ground's bounce", () => {
    const light = resolveHemisphereLight(inputs(), createHemisphereLight());
    const up = hemisphereIrradiance(light, 1);
    const wall = hemisphereIrradiance(light, 0);
    const down = hemisphereIrradiance(light, -1);
    expect(up).toBeCloseTo(light.intensity, 6);
    expect(wall).toBeLessThan(up);
    expect(down).toBeLessThan(wall);
    expect(down).toBeGreaterThan(0);
  });
});

describe("ground bounce", () => {
  test("is warm earth by default and off the loaded terrain", () => {
    expect(getGroundBounce(null)).toBe(DEFAULT_GROUND_BOUNCE);
    const earth = groundBounceColor(DEFAULT_GROUND_BOUNCE, new Color());
    expect(earth.r).toBeGreaterThan(earth.b);
  });

  test("snow throws back more light than grass, and grass is green", () => {
    const snow = groundBounceColor(getGroundBounce("SNOW"), new Color());
    const grass = groundBounceColor(getGroundBounce("GRASS"), new Color());
    expect(luminanceOf(snow)).toBeGreaterThan(luminanceOf(grass));
    expect(grass.g).toBeGreaterThan(grass.b);
  });
});
