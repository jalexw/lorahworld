import { describe, expect, test } from "bun:test";
import { CLOUD_BASE_HEIGHT, CLOUD_FADE_END, CLOUD_THICKNESS } from "../weather/clouds/cloud-layer";
import {
  cloudInTheWay,
  isRayUnderTerrain,
  LENS_FLARE_RAY_REACH,
  SUN_SAMPLE_OFFSETS,
  sunRayTransmittance,
  sunSampleDirection,
  type ILensFlareWorld,
} from "./lens-flare-occlusion";
import {
  advanceLensFlareVisibility,
  createLensFlareVisibility,
  LENS_FLARE_RAYS_PER_FRAME,
  resetLensFlareVisibility,
} from "./lens-flare-visibility";

type V3 = [number, number, number];

function unit(x: number, y: number, z: number): V3 {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

const OPEN_SKY: ILensFlareWorld = {
  isOccluderAt: () => false,
  sampleTerrainHeight: () => 0,
  isCloudedAt: () => false,
};
const EYE: V3 = [0.5, 1.7, 0.5];
/** A sun a little up in the west. */
const SUN: V3 = unit(-1, 0.4, 0);
const SUN_RADIUS = 0.0475;

describe("the sun's rays", () => {
  test("open sky lets all the light through", () => {
    expect(sunRayTransmittance(EYE, SUN, OPEN_SKY)).toBe(1);
  });

  test("a block in the way stops the ray; one off to the side or beyond the reach does not", () => {
    const wall = (x: number): ILensFlareWorld => ({
      ...OPEN_SKY,
      // A tall wall across the ray, one cell thick
      isOccluderAt: (cx, cy) => cx === x && cy >= 0 && cy < 200,
    });
    expect(sunRayTransmittance(EYE, SUN, wall(-5))).toBe(0);
    expect(sunRayTransmittance(EYE, SUN, wall(5))).toBe(1);
    expect(sunRayTransmittance(EYE, SUN, wall(-(LENS_FLARE_RAY_REACH + 20)))).toBe(1);
  });

  test("a hill between the eye and the sun stops it", () => {
    const hill: ILensFlareWorld = { ...OPEN_SKY, sampleTerrainHeight: (x) => (x < -20 && x > -40 ? 30 : 0) };
    expect(isRayUnderTerrain(EYE, SUN, LENS_FLARE_RAY_REACH, hill.sampleTerrainHeight)).toBe(true);
    expect(sunRayTransmittance(EYE, SUN, hill)).toBe(0);
    // The same hill is no bother to a sun high overhead
    expect(sunRayTransmittance(EYE, unit(-0.2, 1, 0), hill)).toBe(1);
    expect(isRayUnderTerrain(EYE, SUN, LENS_FLARE_RAY_REACH, () => 0)).toBe(false);
  });

  test("a cloud dims it where the ray crosses the cloud layer, and only there", () => {
    const layer = CLOUD_BASE_HEIGHT + CLOUD_THICKNESS / 2;
    const up: V3 = unit(0.3, 1, 0.1);
    const t = (layer - EYE[1]) / up[1];
    const crossing: [number, number] = [EYE[0] + up[0] * t, EYE[2] + up[2] * t];
    const cloudAt = (x: number, z: number): boolean =>
      Math.abs(x - crossing[0]) < 2 && Math.abs(z - crossing[1]) < 2;
    expect(cloudInTheWay(EYE, up, cloudAt)).toBeCloseTo(1, 5);
    expect(sunRayTransmittance(EYE, up, { ...OPEN_SKY, isCloudedAt: cloudAt })).toBeCloseTo(0, 5);
    expect(cloudInTheWay(EYE, unit(-0.3, 1, 0.1), cloudAt)).toBe(0);
    // From over the clouds, or looking level or down, no cloud is in the way
    expect(cloudInTheWay([0, layer + 10, 0], up, () => true)).toBe(0);
    expect(cloudInTheWay(EYE, unit(1, 0, 0), () => true)).toBe(0);
    expect(cloudInTheWay(EYE, unit(1, -0.5, 0), () => true)).toBe(0);
  });

  test("clouds fade out toward the horizon, as the cloud layer itself does", () => {
    const low: V3 = unit(1, 0.05, 0);
    const far = (CLOUD_BASE_HEIGHT - EYE[1]) / low[1];
    expect(far).toBeGreaterThan(CLOUD_FADE_END);
    expect(cloudInTheWay(EYE, low, () => true)).toBe(0);
    const mid = cloudInTheWay(EYE, unit(1, 0.12, 0), () => true);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});

describe("the samples across the sun's disc", () => {
  test("are unit directions, the first at the sun's middle and the rest its radius away", () => {
    const out: V3 = [0, 0, 0];
    for (const sun of [SUN, unit(0, 1, 0), unit(0.3, 0.2, -0.9)]) {
      for (let index = 0; index < SUN_SAMPLE_OFFSETS.length; index++) {
        const direction = sunSampleDirection(sun, index, SUN_RADIUS, out);
        expect(Math.hypot(...direction)).toBeCloseTo(1, 6);
        const angle = Math.acos(Math.min(1, direction[0] * sun[0] + direction[1] * sun[1] + direction[2] * sun[2]));
        const [right, up] = SUN_SAMPLE_OFFSETS[index]!;
        expect(angle).toBeCloseTo(Math.atan(Math.hypot(right, up) * Math.tan(SUN_RADIUS)), 5);
      }
    }
  });

  test("the up samples are higher in the sky than the down ones", () => {
    const up = [...sunSampleDirection(SUN, 3, SUN_RADIUS, [0, 0, 0])];
    const down = [...sunSampleDirection(SUN, 4, SUN_RADIUS, [0, 0, 0])];
    expect(up[1]!).toBeGreaterThan(SUN[1]);
    expect(down[1]!).toBeLessThan(SUN[1]);
  });
});

describe("the sun's visibility, frame to frame", () => {
  test("the first look takes the rays' answer outright", () => {
    const state = createLensFlareVisibility();
    expect(advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, OPEN_SKY, 1 / 60)).toBe(1);
    expect(state.primed).toBe(true);
    const hidden = createLensFlareVisibility();
    const wall: ILensFlareWorld = { ...OPEN_SKY, isOccluderAt: (x) => x === -4 };
    expect(advanceLensFlareVisibility(hidden, EYE, SUN, SUN_RADIUS, wall, 1 / 60)).toBe(0);
  });

  test("after that it traces a couple of rays a frame and eases", () => {
    const state = createLensFlareVisibility();
    let traced = 0;
    const counting = (world: ILensFlareWorld): ILensFlareWorld => ({
      ...world,
      sampleTerrainHeight: (x, z) => world.sampleTerrainHeight(x, z),
      isCloudedAt: (x, z) => {
        traced += 1;
        return world.isCloudedAt(x, z);
      },
    });
    // One cloud lookup per ray that clears the blocks and the terrain
    advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, counting(OPEN_SKY), 1 / 60);
    expect(traced).toBe(SUN_SAMPLE_OFFSETS.length);
    traced = 0;
    advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, counting(OPEN_SKY), 1 / 60);
    expect(traced).toBe(LENS_FLARE_RAYS_PER_FRAME);

    // A wall goes up: the flare dies away over a few frames, not at once
    const wall: ILensFlareWorld = { ...OPEN_SKY, isOccluderAt: (x) => x === -4 };
    const first = advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, wall, 1 / 60);
    expect(first).toBeLessThan(1);
    expect(first).toBeGreaterThan(0.5);
    let value = first;
    for (let frame = 0; frame < 120; frame++) {
      const next = advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, wall, 1 / 60);
      expect(next).toBeLessThanOrEqual(value);
      value = next;
    }
    expect(value).toBeLessThan(0.001);
  });

  test("a sun half behind an edge is half visible", () => {
    // Everything left of the sun's middle (to the south, looking west) is walled off
    const half: ILensFlareWorld = { ...OPEN_SKY, isOccluderAt: (x, _y, z) => x === -6 && z >= 1 };
    const state = createLensFlareVisibility();
    const value = advanceLensFlareVisibility(state, EYE, SUN, 0.2, half, 1 / 60);
    expect(value).toBeGreaterThan(0);
    expect(value).toBeLessThan(1);
  });

  test("resetting forgets it, so the next look starts afresh", () => {
    const state = createLensFlareVisibility();
    advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, OPEN_SKY, 1 / 60);
    resetLensFlareVisibility(state);
    expect(state.value).toBe(0);
    expect(state.primed).toBe(false);
    expect(advanceLensFlareVisibility(state, EYE, SUN, SUN_RADIUS, OPEN_SKY, 0)).toBe(1);
  });
});
