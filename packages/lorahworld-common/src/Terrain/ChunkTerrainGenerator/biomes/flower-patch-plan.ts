// flower-patch-plan.ts
//
// Where a chunk's flower patches grow, from its biome's roll
// (flower-patches.ts) and a seeded random stream. Pure: the same roll and
// stream always plan the same patches. Each patch is one species, its
// centre kept FLOWER_PATCH_RADIUS in from the chunk edges so every flower
// stays inside the chunk (generation is per-chunk independent), its flowers
// clumped towards the centre.

import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import { integerInRange, pickWeighted, type TSeededRandom } from "../seeded-random";
import { FLOWER_PATCH_RADIUS, type IFlowerPatchRoll } from "./flower-patches";

export interface IFlowerPatchPlan {
  block_type: FlowerBlockType;
  /** Chunk-local cell the patch clumps round. */
  center: readonly [local_x: number, local_z: number];
  /** Chunk-local cells of the patch's flowers: distinct, inside the chunk. */
  cells: readonly (readonly [local_x: number, local_z: number])[];
}

/**
 * An offset in [-radius, radius] that favours the middle: the sum of two
 * rolls is triangular, so a patch is thick at its heart and thins out.
 */
function clumpedOffset(random: TSeededRandom, radius: number): number {
  return Math.round((random() + random() - 1) * radius);
}

/**
 * Plan a chunk's flower patches: how many the roll gives, which flower
 * each is, where it centres, and up to its size of distinct cells round
 * that centre (a few extra draws make up for cells drawn twice, so a patch
 * rarely falls short).
 */
export function planFlowerPatches(
  roll: IFlowerPatchRoll | null,
  random: TSeededRandom,
  chunk_size: number,
): IFlowerPatchPlan[] {
  if (!roll || roll.flowers.length === 0 || chunk_size <= 0) {
    return [];
  }
  const radius = FLOWER_PATCH_RADIUS;
  const lowest_center = Math.min(radius, Math.floor((chunk_size - 1) / 2));
  const highest_center = Math.max(lowest_center, chunk_size - 1 - radius);
  const patch_count = integerInRange(roll.patches, random());
  const patches: IFlowerPatchPlan[] = [];
  for (let patch = 0; patch < patch_count; patch++) {
    const block_type = pickWeighted(roll.flowers, random()).block_type;
    const center_x = integerInRange([lowest_center, highest_center], random());
    const center_z = integerInRange([lowest_center, highest_center], random());
    const size = integerInRange(roll.size, random());
    const taken = new Set<string>();
    const cells: [number, number][] = [];
    for (let draw = 0; draw < size * 3 && cells.length < size; draw++) {
      const x = center_x + clumpedOffset(random, radius);
      const z = center_z + clumpedOffset(random, radius);
      const key = `${x},${z}`;
      if (x < 0 || z < 0 || x >= chunk_size || z >= chunk_size || taken.has(key)) {
        continue;
      }
      taken.add(key);
      cells.push([x, z]);
    }
    patches.push({ block_type, center: [center_x, center_z], cells });
  }
  return patches;
}
