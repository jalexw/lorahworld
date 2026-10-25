import { describe, expect, it } from "bun:test";
import type { BlockType } from "@lorahworld/common/Blocks";
import type { IBirdTerrainSamplers } from "../bird-ground";
import { getBirdKindDefinition } from "../bird-kinds";
import { createBirdPose } from "../bird-pose";
import { HOP_SECONDS, createPerchedStance, hopPeriod, perchedBirdStance } from "./perched-stance";
import { LANDING_SECONDS, TAKE_OFF_SECONDS, landingPose, takeOffPose } from "./take-off-flight";
import { createPerchGroup, findBlockPerch, isPerchBlock, PERCH_HOP_RADIUS } from "./perch-groups";
import { perchSpawnAt } from "./perch-spawns";

const MEADOW: IBirdTerrainSamplers = { ground: () => 2, water: () => null, surface: () => "GRASS" };
const SEA: IBirdTerrainSamplers = { ground: () => -3, water: () => 0, surface: () => "SAND" };
const NO_BLOCKS = (): BlockType | undefined => undefined;

describe("a perched bird", () => {
  it("hops about its spot, never further than its radius, pecking between hops", () => {
    const stance = createPerchedStance();
    let hops = 0;
    let pecks = 0;
    for (let t = 1000; t < 1060; t += 0.05) {
      perchedBirdStance(77, 2, t, PERCH_HOP_RADIUS, stance);
      expect(Math.hypot(stance.dx, stance.dz)).toBeLessThanOrEqual(PERCH_HOP_RADIUS + 1e-9);
      expect(stance.lift).toBeGreaterThanOrEqual(0);
      hops += stance.lift > 0.05 ? 1 : 0;
      pecks += stance.pitch < -0.3 ? 1 : 0;
    }
    expect(hops).toBeGreaterThan(0);
    expect(pecks).toBeGreaterThan(0);
    expect(hopPeriod(77, 2)).toBeGreaterThan(HOP_SECONDS);
  });

  it("is a pure function of the clock: every client sees the same hop", () => {
    const a = perchedBirdStance(5, 1, 4321.7, 1.5, createPerchedStance());
    const b = perchedBirdStance(5, 1, 4321.7, 1.5, createPerchedStance());
    expect(a).toEqual(b);
  });
});

describe("taking off and landing", () => {
  const songbird = getBirdKindDefinition("songbird");
  const flight = { from_x: 0, from_y: 2, from_z: 0, dir_x: 1, dir_z: 0, seed: 0.5 };

  it("bursts up and away along the way it flees, then fades out", () => {
    const pose = createBirdPose();
    expect(takeOffPose(flight, songbird, 0.5, pose)).toBe(true);
    const early = { ...pose };
    expect(takeOffPose(flight, songbird, 3, pose)).toBe(true);
    expect(pose.y).toBeGreaterThan(early.y);
    expect(pose.x).toBeGreaterThan(early.x);
    expect(early.scale).toBe(1);
    expect(takeOffPose(flight, songbird, TAKE_OFF_SECONDS - 0.1, pose)).toBe(true);
    expect(pose.scale).toBeLessThan(0.2);
    expect(takeOffPose(flight, songbird, TAKE_OFF_SECONDS, pose)).toBe(false);
  });

  it("lands on its spot", () => {
    const pose = createBirdPose();
    expect(landingPose(flight, songbird, LANDING_SECONDS - 0.01, pose)).toBe(true);
    expect(Math.hypot(pose.x, pose.y - 2, pose.z)).toBeLessThan(0.2);
    expect(landingPose(flight, songbird, LANDING_SECONDS, pose)).toBe(false);
  });
});

describe("perch groups", () => {
  it("land the meadow's songbirds and the shore's gulls, floating on the sea", () => {
    const spawn = perchSpawnAt(1, 0, 0, 5);
    const meadow = createPerchGroup(spawn, MEADOW, NO_BLOCKS);
    expect(meadow?.kind.id).toBe("songbird");
    expect(meadow?.on_water).toBe(false);
    const sea = createPerchGroup(spawn, SEA, NO_BLOCKS);
    expect(sea?.kind.id).toBe("gull");
    expect(sea?.on_water).toBe(true);
    // A desert with no water near brings no birds down; unloaded ground waits
    expect(createPerchGroup(spawn, { ...MEADOW, surface: () => "SAND" }, NO_BLOCKS)).toBeNull();
    expect(createPerchGroup(spawn, { ...MEADOW, surface: () => null }, NO_BLOCKS)).toBeUndefined();
  });

  it("perch on top of a block column rising over the ground (a trunk, a canopy), not under it", () => {
    const trunk = (x: number, y: number, z: number): BlockType | undefined =>
      x === 3 && z === 4 && y >= 2 && y <= 6 ? "DEAD_LOG" : undefined;
    expect(findBlockPerch(3.4, 4.6, 2, trunk)).toEqual({ x: 3.5, y: 7, z: 4.5 });
    // A grass tuft on the ground is no perch
    expect(findBlockPerch(3.4, 4.6, 2, (x, y) => (y === 2 ? "TALL_GRASS" : undefined))).toBeNull();
    expect(isPerchBlock("LEAVES")).toBe(true);
    expect(isPerchBlock("BIRD_NEST")).toBe(true);
    expect(isPerchBlock("FLOWER")).toBe(false);
  });
});
