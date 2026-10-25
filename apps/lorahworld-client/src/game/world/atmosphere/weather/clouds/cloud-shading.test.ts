import { describe, expect, test } from "bun:test";
import { resolveCloudShading, type ICloudShading, type IRgb } from "./cloud-shading";
import { CLOUD_SHADOW_MAX_STRENGTH, resolveCloudShadowStrength } from "./cloud-shadow";

function shade(daylight: number, overcast: number, moon_light: number = 0): ICloudShading {
  return resolveCloudShading(
    { daylight, overcast, moon_light },
    { top: { r: 0, g: 0, b: 0 }, bottom: { r: 0, g: 0, b: 0 } },
  );
}

function luminance(c: IRgb): number {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

describe("cloud shading", () => {
  test("is bright white on top on a clear day, paler blue-grey underneath", () => {
    const { top, bottom } = shade(1, 0);
    expect(top.r).toBeCloseTo(1);
    expect(top.g).toBeCloseTo(1);
    expect(top.b).toBeCloseTo(1);
    expect(luminance(bottom)).toBeLessThan(luminance(top));
    expect(bottom.b).toBeGreaterThan(bottom.r);
  });

  test("greys as the weather overcasts, darkest in a storm", () => {
    const clear = luminance(shade(1, 0).bottom);
    const cloudy = luminance(shade(1, 0.65).bottom);
    const storm = luminance(shade(1, 1).bottom);
    expect(cloudy).toBeLessThan(clear);
    expect(storm).toBeLessThan(cloudy);
    expect(storm).toBeLessThan(0.05);
  });

  test("dims to a dark blue-grey at night, silvered by the moon", () => {
    const night = shade(0, 0);
    expect(luminance(night.top)).toBeLessThan(0.02);
    expect(night.top.b).toBeGreaterThan(night.top.r);
    const moonlit = shade(0, 0, 1);
    expect(luminance(moonlit.top)).toBeGreaterThan(luminance(night.top) * 3);
    expect(luminance(moonlit.top)).toBeLessThan(luminance(shade(1, 0).top));
  });

  test("brightens steadily through the dawn", () => {
    let last = -1;
    for (const daylight of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      const l = luminance(shade(daylight, 0.3).top);
      expect(l).toBeGreaterThanOrEqual(last);
      last = l;
    }
  });

  test("writes into the colours it is given", () => {
    const out: ICloudShading = { top: { r: 0, g: 0, b: 0 }, bottom: { r: 0, g: 0, b: 0 } };
    const top = out.top;
    expect(resolveCloudShading({ daylight: 1, overcast: 0, moon_light: 0 }, out).top).toBe(top);
  });
});

describe("cloud shadows", () => {
  test("fall by day under broken cloud", () => {
    expect(resolveCloudShadowStrength({ daylight: 1, directional_intensity: 1, cloud_cover: 0.2 })).toBeCloseTo(
      CLOUD_SHADOW_MAX_STRENGTH,
    );
    expect(resolveCloudShadowStrength({ daylight: 1, directional_intensity: 0.75, cloud_cover: 0.75 })).toBeGreaterThan(0.4);
  });

  test("are gone at night, without clouds, without sun and under a solid deck", () => {
    expect(resolveCloudShadowStrength({ daylight: 0, directional_intensity: 0.08, cloud_cover: 0.5 })).toBe(0);
    expect(resolveCloudShadowStrength({ daylight: 1, directional_intensity: 1, cloud_cover: 0 })).toBe(0);
    expect(resolveCloudShadowStrength({ daylight: 1, directional_intensity: 0, cloud_cover: 0.5 })).toBe(0);
    expect(resolveCloudShadowStrength({ daylight: 1, directional_intensity: 0.4, cloud_cover: 1 })).toBe(0);
  });

  test("never go wrong on bad numbers", () => {
    expect(resolveCloudShadowStrength({ daylight: Number.NaN, directional_intensity: 1, cloud_cover: 0.5 })).toBe(0);
    expect(resolveCloudShadowStrength({ daylight: 1, directional_intensity: Number.NaN, cloud_cover: 0.5 })).toBe(0);
  });
});
