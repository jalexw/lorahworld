// lighting-balance.test.ts
//
// The sky light and the hemisphere light replaced a flat ambient light and a
// directional light fixed at DIRECTIONAL_LIGHT_POSITION. They must not make
// the world darker or brighter overall by day: this lights a ground face
// and the four walls of a block (the ground weighted as much as the walls
// together) under both through a clear overworld day and compares.

import { describe, expect, test } from "bun:test";
import { Color, SRGBColorSpace, Vector3 } from "three";
import { resolveAtmosphereLook } from "@lorahworld/common/Atmosphere";
import { getDaylightFactor } from "@lorahworld/common/WorldTime";
import { getMoonDirection, getSunDirection } from "../celestial-sphere";
import { createSkyLight, resolveSkyLight } from "./sky-light";
import {
  createHemisphereLight,
  getGroundBounce,
  groundBounceColor,
  hemisphereIrradiance,
  luminanceOf,
  resolveHemisphereLight,
} from "./hemisphere-light";

/** The light the scene had before: ambient everywhere, sun from a fixed point. */
const OLD_LIGHT_DIRECTION = new Vector3(10, 10, 5).normalize();

const FACES: readonly { normal: Vector3; weight: number }[] = [
  { normal: new Vector3(0, 1, 0), weight: 0.5 },
  { normal: new Vector3(1, 0, 0), weight: 0.125 },
  { normal: new Vector3(-1, 0, 0), weight: 0.125 },
  { normal: new Vector3(0, 0, 1), weight: 0.125 },
  { normal: new Vector3(0, 0, -1), weight: 0.125 },
];

function brightnessAt(phase: number, moon_cycle_phase: number): { old: number; now: number; daylight: number } {
  const daylight: number = getDaylightFactor(phase);
  const look = resolveAtmosphereLook({
    atmosphere: "overworld",
    weather: "clear",
    daylight,
    phase,
    moon_cycle_phase,
  });
  const sky = resolveSkyLight(
    {
      sun_direction: new Vector3(...getSunDirection(phase)),
      moon_direction: new Vector3(...getMoonDirection(phase, moon_cycle_phase)),
      directional_intensity: look.directional_intensity,
      sun_visibility: look.sun_visibility,
      moon_light: look.moon_light,
      blood_moon: false,
      has_sun: true,
      has_moon: true,
    },
    createSkyLight(),
  );
  const hemisphere = resolveHemisphereLight(
    {
      sky_zenith: new Color().setRGB(...look.zenith, SRGBColorSpace),
      sky_horizon: new Color().setRGB(...look.sky, SRGBColorSpace),
      daylight,
      ambient_intensity: look.ambient_intensity,
      sky_scatter: sky.sky_scatter,
      lightning_flash: 0,
      blood_moon_glow: 0,
      ground_color: groundBounceColor(getGroundBounce("GRASS"), new Color()),
    },
    createHemisphereLight(),
  );
  let old = 0;
  let now = 0;
  for (const { normal, weight } of FACES) {
    old += weight * (look.ambient_intensity + look.directional_intensity * Math.max(0, normal.dot(OLD_LIGHT_DIRECTION)));
    now +=
      weight *
      (hemisphereIrradiance(hemisphere, normal.y) +
        sky.intensity * luminanceOf(sky.color) * Math.max(0, normal.dot(sky.direction)));
  }
  return { old, now, daylight };
}

describe("lighting balance", () => {
  test("the day is as bright overall as it was under the fixed light", () => {
    let old = 0;
    let now = 0;
    for (let phase = 0; phase < 1; phase += 1 / 96) {
      const sample = brightnessAt(phase, 0.5);
      if (sample.daylight < 0.95) {
        continue;
      }
      // No moment of the day strays far from it either
      expect(sample.now / sample.old).toBeGreaterThan(0.9);
      expect(sample.now / sample.old).toBeLessThan(1.1);
      old += sample.old;
      now += sample.now;
    }
    expect(now / old).toBeGreaterThan(0.97);
    expect(now / old).toBeLessThan(1.03);
  });

  test("a moonless night is as dark as it was, and a full moon lights it modestly", () => {
    const moonless = brightnessAt(0.75, 0);
    expect(moonless.now / moonless.old).toBeGreaterThan(0.85);
    expect(moonless.now / moonless.old).toBeLessThan(1.15);
    const fullMoon = brightnessAt(0.75, 0.5);
    expect(fullMoon.now).toBeGreaterThan(moonless.now);
    expect(fullMoon.now / fullMoon.old).toBeLessThan(1.35);
    // Still night: far below the day
    expect(fullMoon.now).toBeLessThan(brightnessAt(0.25, 0.5).now / 2.5);
  });
});
