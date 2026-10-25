import { describe, expect, it } from "bun:test";
import { MAX_WIND_SPEED, resolveWind } from "../../atmosphere/wind";
import {
  advanceBlockWeatherUniforms,
  blockWindForce,
  createBlockWeatherUniforms,
} from "./block-weather-uniforms";

describe("block weather uniforms", () => {
  it("carries the wind's heading, its gusting force and the clock", () => {
    const uniforms = createBlockWeatherUniforms();
    const vector = uniforms.uBlockWind.value;
    const wind = resolveWind(123_456, 0.8, 7);
    advanceBlockWeatherUniforms({ wind, wetness: 0.4, elapsed: 12.5 }, uniforms);
    expect(uniforms.uBlockWind.value).toBe(vector); // written in place
    expect(vector.x).toBeCloseTo(wind.x, 6);
    expect(vector.y).toBeCloseTo(wind.z, 6);
    expect(vector.z).toBeCloseTo(wind.speed / MAX_WIND_SPEED, 6);
    expect(vector.w).toBe(12.5);
    expect(uniforms.uBlockWetness.value).toBeCloseTo(0.4, 6);
  });

  it("is still in still air and full force in a gusting gale", () => {
    expect(blockWindForce(0)).toBe(0);
    expect(blockWindForce(MAX_WIND_SPEED)).toBe(1);
    expect(blockWindForce(MAX_WIND_SPEED * 3)).toBe(1);
    expect(blockWindForce(Number.NaN)).toBe(0);
  });

  it("clamps the wetness", () => {
    const uniforms = createBlockWeatherUniforms();
    advanceBlockWeatherUniforms({ wind: resolveWind(0, 0), wetness: 3, elapsed: 0 }, uniforms);
    expect(uniforms.uBlockWetness.value).toBe(1);
    advanceBlockWeatherUniforms({ wind: resolveWind(0, 0), wetness: -1, elapsed: 0 }, uniforms);
    expect(uniforms.uBlockWetness.value).toBe(0);
  });
});
