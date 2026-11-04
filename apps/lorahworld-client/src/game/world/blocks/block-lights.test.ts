import { describe, expect, it } from "bun:test";
import { BLOCK_TYPES, createWorldBlock } from "@lorahworld/common/Blocks";
import {
  BLOCK_LIGHT_PROFILES,
  blockLightIntensity,
  blockLightPosition,
  getBlockLightProfile,
  MAX_BLOCK_LIGHTS,
  selectBlockLights,
} from "./block-lights";
import { CAMPFIRE_LIGHT_HEIGHT, CAMPFIRE_LIGHT_INTENSITY } from "./campfire-lights";

describe("block lights", () => {
  it("lights campfires, lanterns and candles, and nothing else", () => {
    const glowing = BLOCK_TYPES.filter((block_type) => getBlockLightProfile(block_type) !== null);
    expect(glowing).toEqual(["CAMPFIRE", "LANTERN", "CANDLES"]);
    expect(BLOCK_LIGHT_PROFILES.CAMPFIRE!.height).toBe(CAMPFIRE_LIGHT_HEIGHT);
    expect(BLOCK_LIGHT_PROFILES.CAMPFIRE!.intensity).toBe(CAMPFIRE_LIGHT_INTENSITY);
  });

  it("gives candles a softer, shorter, more flickering glow than a lantern", () => {
    const lantern = getBlockLightProfile("LANTERN")!;
    const candles = getBlockLightProfile("CANDLES")!;
    expect(candles.distance).toBeLessThan(lantern.distance);
    expect(candles.intensity).toBeLessThan(lantern.intensity);
    expect(candles.flicker).toBeGreaterThan(lantern.flicker);
  });

  it("gives a lantern a smaller, steadier glow than a campfire", () => {
    const campfire = getBlockLightProfile("CAMPFIRE")!;
    const lantern = getBlockLightProfile("LANTERN")!;
    expect(lantern.distance).toBeLessThan(campfire.distance);
    expect(lantern.intensity).toBeLessThan(campfire.intensity);
    expect(lantern.flicker).toBeLessThan(campfire.flicker);
    // Warm gold: red leads green, green leads blue
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(lantern.color.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g!);
    expect(g).toBeGreaterThan(b!);
  });

  it("hangs each light over the middle of its block's cell, at its own height", () => {
    const lantern = getBlockLightProfile("LANTERN")!;
    expect(blockLightPosition(createWorldBlock("LANTERN", [2, 3, -4]), lantern)).toEqual([
      2.5,
      3 + lantern.height,
      -3.5,
    ]);
  });

  it("picks the nearest glowing blocks of either kind, up to the limit", () => {
    const blocks = [
      createWorldBlock("CAMPFIRE", [10, 0, 0]),
      createWorldBlock("LANTERN", [2, 0, 0]),
      createWorldBlock("STONE", [1, 0, 0]),
      createWorldBlock("LANTERN", [-5, 0, 0]),
      createWorldBlock("CAMPFIRE", [30, 0, 0]),
    ];
    const lit = selectBlockLights(blocks, [0, 0, 0], 3);
    expect(lit.map((light) => light.key)).toEqual(["2,0,0", "-5,0,0", "10,0,0"]);
    expect(lit[0]!.profile).toBe(getBlockLightProfile("LANTERN")!);
    expect(lit[2]!.profile).toBe(getBlockLightProfile("CAMPFIRE")!);
    expect(selectBlockLights(blocks, [0, 0, 0])).toHaveLength(4);
    expect(selectBlockLights(blocks, [0, 0, 0], 0)).toHaveLength(0);
    expect(MAX_BLOCK_LIGHTS).toBeGreaterThanOrEqual(6);
  });

  it("flickers each light within its own profile, never going dark", () => {
    for (const profile of [getBlockLightProfile("CAMPFIRE")!, getBlockLightProfile("LANTERN")!]) {
      for (let t = 0; t < 20; t += 0.05) {
        const intensity = blockLightIntensity(t, 0.7, profile);
        expect(intensity).toBeGreaterThan(profile.intensity * (1 - profile.flicker) - 1e-9);
        expect(intensity).toBeLessThan(profile.intensity * (1 + profile.flicker) + 1e-9);
      }
    }
  });
});
