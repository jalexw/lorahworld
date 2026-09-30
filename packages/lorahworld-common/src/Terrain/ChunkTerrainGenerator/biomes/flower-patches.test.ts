import { describe, expect, it } from "bun:test";
import { FLOWER_BLOCK_TYPES, isFlowerBlockType } from "@/Blocks/flower-block-types";
import { createSeededRandom } from "../seeded-random";
import { BIOME_IDS } from "./biome-registry";
import { BIOME_DECORATION_COUNTS, DECORATION_ORDER, DECORATION_SALT_INDEX } from "./decoration-counts";
import { planChunkDecorations } from "./decorations";
import {
  BIOME_FLOWER_PATCHES,
  FLOWER_PATCH_RADIUS,
  listBiomesGrowingFlower,
  type IFlowerPatchRoll,
} from "./flower-patches";
import { planFlowerPatches } from "./flower-patch-plan";

const SEED = 0xf10e_5eed;
const CHUNK_SIZE = 10;

describe("flower patches", () => {
  it("grow every flower in some biome, and none in the water, on beaches or in deserts", () => {
    for (const flower of FLOWER_BLOCK_TYPES) {
      expect(listBiomesGrowingFlower(flower).length).toBeGreaterThan(0);
    }
    for (const biome of ["ocean", "frozen_ocean", "beach", "stony_shore", "desert"] as const) {
      expect(BIOME_FLOWER_PATCHES[biome]).toBeNull();
    }
    for (const biome of BIOME_IDS) {
      const roll = BIOME_FLOWER_PATCHES[biome];
      if (!roll) continue;
      expect(roll.flowers.length).toBeGreaterThan(0);
      expect(roll.patches[0]).toBeLessThanOrEqual(roll.patches[1]);
      expect(roll.size[0]).toBeGreaterThanOrEqual(1);
      expect(roll.size[0]).toBeLessThanOrEqual(roll.size[1]);
      for (const flower of roll.flowers) {
        expect(isFlowerBlockType(flower.block_type)).toBe(true);
        expect(flower.weight).toBeGreaterThan(0);
      }
    }
  });

  it("plans patches of one flower each, clumped round a centre inside the chunk", () => {
    const roll: IFlowerPatchRoll = BIOME_FLOWER_PATCHES.plains!;
    for (let stream = 0; stream < 300; stream++) {
      const patches = planFlowerPatches(roll, createSeededRandom(stream), CHUNK_SIZE);
      expect(patches.length).toBeGreaterThanOrEqual(roll.patches[0]);
      expect(patches.length).toBeLessThanOrEqual(roll.patches[1]);
      for (const patch of patches) {
        expect(roll.flowers.some((flower) => flower.block_type === patch.block_type)).toBe(true);
        expect(patch.cells.length).toBeGreaterThanOrEqual(1);
        expect(patch.cells.length).toBeLessThanOrEqual(roll.size[1]);
        const keys = new Set(patch.cells.map(([x, z]) => `${x},${z}`));
        expect(keys.size).toBe(patch.cells.length);
        for (const [x, z] of patch.cells) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(z).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(CHUNK_SIZE);
          expect(z).toBeLessThan(CHUNK_SIZE);
          expect(Math.abs(x - patch.center[0])).toBeLessThanOrEqual(FLOWER_PATCH_RADIUS);
          expect(Math.abs(z - patch.center[1])).toBeLessThanOrEqual(FLOWER_PATCH_RADIUS);
        }
      }
    }
    // The same stream always plans the same patches; no roll plans nothing
    expect(planFlowerPatches(roll, createSeededRandom(7), CHUNK_SIZE)).toEqual(
      planFlowerPatches(roll, createSeededRandom(7), CHUNK_SIZE),
    );
    expect(planFlowerPatches(null, createSeededRandom(7), CHUNK_SIZE)).toEqual([]);
  });

  it("keeps flowers of a kind together: most have one of their own kind beside them", () => {
    let flowers = 0;
    let beside_own_kind = 0;
    for (let x = -30; x <= 30; x++) {
      for (let y = -30; y <= 30; y++) {
        const plans = planChunkDecorations(SEED, x, y, CHUNK_SIZE).filter((plan) =>
          isFlowerBlockType(plan.block_type),
        );
        for (const plan of plans) {
          flowers++;
          const neighbour = plans.some(
            (other) =>
              other !== plan &&
              other.block_type === plan.block_type &&
              Math.abs(other.cell[0] - plan.cell[0]) <= 1 &&
              Math.abs(other.cell[2] - plan.cell[2]) <= 1,
          );
          if (neighbour) beside_own_kind++;
        }
      }
    }
    expect(flowers).toBeGreaterThan(500);
    expect(beside_own_kind / flowers).toBeGreaterThan(0.7);
  });

  it("salts every scattered kind with its own index, unchanged since the flowers left the scatter", () => {
    expect(Object.keys(DECORATION_SALT_INDEX).sort()).toEqual([...DECORATION_ORDER].sort());
    expect(new Set(Object.values(DECORATION_SALT_INDEX)).size).toBe(DECORATION_ORDER.length);
    expect(DECORATION_SALT_INDEX).toEqual({
      TALL_GRASS: 0,
      STONES: 2,
      BUSH: 3,
      BERRY_BUSH: 4,
      DEAD_BUSH: 10,
      FERN: 11,
      MUSHROOM: 12,
      // Appended after the flowers left the scatter: the next unused index
      PUMPKIN: 13,
    });
    for (const biome of BIOME_IDS) {
      expect(Object.keys(BIOME_DECORATION_COUNTS[biome]).some(isFlowerKey)).toBe(false);
    }
  });
});

function isFlowerKey(key: string): boolean {
  return (FLOWER_BLOCK_TYPES as readonly string[]).includes(key);
}
