import { describe, expect, test } from "bun:test";
import { getDawnMistFactor, resolveAtmosphereFog } from "./atmosphere-fog";
import { getAtmosphereTypeDefinition } from "./AtmosphereType";
import { MIDNIGHT_PHASE, NOON_PHASE, SUNRISE_PHASE, SUNSET_PHASE } from "@/WorldTime";

const overworld = getAtmosphereTypeDefinition("overworld").look;
const cavern = getAtmosphereTypeDefinition("cavern").look;

describe("dawn mist", () => {
  test("is thickest at sunrise and gone by noon, sunset and midnight", () => {
    expect(getDawnMistFactor(SUNRISE_PHASE)).toBe(1);
    for (const phase of [NOON_PHASE, SUNSET_PHASE, MIDNIGHT_PHASE]) {
      expect(getDawnMistFactor(phase)).toBe(0);
    }
  });

  test("gathers just before dawn and burns off through the morning", () => {
    const before = getDawnMistFactor(0.98);
    expect(before).toBeGreaterThan(0);
    expect(before).toBeLessThan(1);
    const morning = getDawnMistFactor(0.07);
    expect(morning).toBeGreaterThan(0);
    expect(morning).toBeLessThan(1);
    expect(getDawnMistFactor(0.04)).toBeGreaterThan(getDawnMistFactor(0.08));
  });

  test("ignores non-finite phases", () => {
    expect(getDawnMistFactor(Number.NaN)).toBe(0);
  });
});

describe("atmosphere fog", () => {
  test("the overworld's fog closes in just before the streamed world ends", () => {
    const fog = resolveAtmosphereFog({
      look: overworld,
      fog_distance_multiplier: 1,
      view_distance: 50,
      mist: 0,
    });
    expect(fog).not.toBeNull();
    expect(fog!.far).toBeLessThanOrEqual(50);
    expect(fog!.far).toBeGreaterThan(40);
    expect(fog!.near).toBeLessThan(fog!.far);
  });

  test("view fog scales with the view distance", () => {
    const near = resolveAtmosphereFog({ look: overworld, fog_distance_multiplier: 1, view_distance: 50, mist: 0 });
    const far = resolveAtmosphereFog({ look: overworld, fog_distance_multiplier: 1, view_distance: 140, mist: 0 });
    expect(far!.far).toBeCloseTo(near!.far * (140 / 50));
  });

  test("without a view distance the overworld has no fog", () => {
    expect(resolveAtmosphereFog({ look: overworld, fog_distance_multiplier: 1, mist: 0 })).toBeNull();
  });

  test("the weather and the mist pull the fog in", () => {
    const base = resolveAtmosphereFog({ look: overworld, fog_distance_multiplier: 1, view_distance: 50, mist: 0 })!;
    const foggy = resolveAtmosphereFog({ look: overworld, fog_distance_multiplier: 0.3, view_distance: 50, mist: 0 })!;
    const misty = resolveAtmosphereFog({ look: overworld, fog_distance_multiplier: 1, view_distance: 50, mist: 0.5 })!;
    expect(foggy.far).toBeCloseTo(base.far * 0.3);
    expect(misty.far).toBeCloseTo(base.far * 0.5);
  });

  test("a cavern's fixed fog wins over a long view", () => {
    const fog = resolveAtmosphereFog({ look: cavern, fog_distance_multiplier: 1, view_distance: 140, mist: 0 });
    expect(fog).toEqual(cavern.fog);
  });

  test("the nearer of fixed and view fog wins", () => {
    const both = { ...cavern, view_fog: { near_fraction: 0.1, far_fraction: 0.2 } };
    const fog = resolveAtmosphereFog({ look: both, fog_distance_multiplier: 1, view_distance: 50, mist: 0 })!;
    expect(fog.far).toBeCloseTo(10);
  });
});
