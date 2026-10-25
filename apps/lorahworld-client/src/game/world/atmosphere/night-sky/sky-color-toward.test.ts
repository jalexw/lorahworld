import { describe, expect, test } from "bun:test";
import { Color, Vector3 } from "three";
import { writeSkyColorToward, type TSkyColorFrame } from "./sky-color-toward";

function nightFrame(overrides: Partial<TSkyColorFrame> = {}): TSkyColorFrame {
  return {
    sky_horizon: new Color(0.02, 0.03, 0.06),
    sky_zenith: new Color(0.001, 0.002, 0.01),
    dusk_glow: new Color(1, 0.4, 0.1),
    dusk_glow_strength: 0,
    sun_direction: new Vector3(0, -1, 0),
    fog_color: new Color(0.02, 0.03, 0.06),
    haze: 0,
    lightning_flash: 0,
    sky_occlusion: 0,
    blood_moon: false,
    daylight: 0,
    moon_visibility: 1,
    ...overrides,
  };
}

function colorToward(frame: TSkyColorFrame, direction: Vector3): Color {
  return writeSkyColorToward(frame, direction.clone().normalize(), new Color());
}

describe("the sky dome's color toward a direction", () => {
  test("runs from the horizon color to the zenith color", () => {
    const frame = nightFrame();
    expect(colorToward(frame, new Vector3(0, 0, 1)).equals(frame.sky_horizon)).toBeTrue();
    const overhead = colorToward(frame, new Vector3(0, 1, 0));
    expect(overhead.r).toBeCloseTo(frame.sky_zenith.r);
    expect(overhead.b).toBeCloseTo(frame.sky_zenith.b);
    const between = colorToward(frame, new Vector3(0, 0.5, 1));
    expect(between.b).toBeLessThan(frame.sky_horizon.b);
    expect(between.b).toBeGreaterThan(frame.sky_zenith.b);
  });

  test("glows low toward the sun's bearing at dusk", () => {
    const frame = nightFrame({ dusk_glow_strength: 1, sun_direction: new Vector3(-1, 0, 0) });
    const sunward = colorToward(frame, new Vector3(-1, 0.05, 0));
    const away = colorToward(frame, new Vector3(1, 0.05, 0));
    expect(sunward.r).toBeGreaterThan(away.r);
  });

  test("a blood moon stains it red, haze washes it to the fog, lightning flashes it", () => {
    const direction = new Vector3(0, 0.7, 0.7);
    const plain = colorToward(nightFrame(), direction);
    const blood = colorToward(nightFrame({ blood_moon: true }), direction);
    expect(blood.r).toBeGreaterThan(plain.r);
    expect(blood.b).toBeLessThan(plain.b);
    const fog = new Color(0.4, 0.4, 0.4);
    expect(colorToward(nightFrame({ haze: 1, fog_color: fog }), direction).equals(fog)).toBeTrue();
    expect(colorToward(nightFrame({ lightning_flash: 1 }), direction).b).toBeGreaterThan(plain.b + 0.5);
  });
});
