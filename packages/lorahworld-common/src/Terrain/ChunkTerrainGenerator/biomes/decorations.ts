// decorations.ts
//
// The ground decorations — non-solid, non-cubic blocks (TALL_GRASS tufts,
// STONES, BUSHes and BERRY_BUSHes, DEAD_BUSHes, the woodland undergrowth:
// FERNs and MUSHROOMs, and the flowers) — grown across flat land chunks
// with a per-biome mix: the scattered kinds one by one (the tables are in
// decoration-counts.ts), then the flowers in single-species patches
// (flower-patches.ts).

import type { BlockCellPosition } from "@/Blocks/Block";
import { hashLatticePoint } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { createSeededRandom, hashLatticeSeed } from "../seeded-random";
import { DECORATION_SEED_OFFSET, FLOWER_PATCH_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import {
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
  DECORATION_SALT_INDEX,
  type DecorationBlockType,
  type ScatteredDecorationBlockType,
} from "./decoration-counts";
import { BIOME_FLOWER_PATCHES } from "./flower-patches";
import { planFlowerPatches } from "./flower-patch-plan";
import { terracedBiomeChunkGround, type TBiomeChunkGround } from "./chunk-ground";
import { planChunkTrees } from "./trees";
import { treeCells } from "./tree-shapes";
import { planChunkBoulders } from "./boulders";
import { boulderCells } from "./boulder-shape";

export {
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
  DECORATION_SALT_INDEX,
  type DecorationBlockType,
  type ScatteredDecorationBlockType,
};

export interface IDecorationPlan {
  block_type: DecorationBlockType;
  /** Lattice cell resting on the chunk's surface. */
  cell: BlockCellPosition;
}

/**
 * Deterministic ground decoration plans for a chunk per
 * {@link BIOME_DECORATION_COUNTS} and {@link BIOME_FLOWER_PATCHES}: first
 * the scattered kinds, then the flower patches. Like trees they grow only
 * where the chunk's ground lets them stand (never on ramps — a tuft would
 * float off the slope —, in the water or on a steep slope), each in the
 * cell resting on its own column's ground, never on the spawn plaza, and a
 * cell a tree stands in (a trunk, a stem, a root) or a boulder rests on is
 * skipped. Every cell lies inside the chunk, so generation stays per-chunk
 * independent; two decorations rolling the same cell keep only the first.
 */
export function planChunkDecorations(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: TBiomeChunkGround = terracedBiomeChunkGround,
): IDecorationPlan[] {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return [];
  }
  const biome = chunkBiome(seed, chunk_x, chunk_y);
  const counts = BIOME_DECORATION_COUNTS[biome];
  const flower_patches = BIOME_FLOWER_PATCHES[biome];
  if (
    DECORATION_ORDER.every((kind) => counts[kind][1] === 0) &&
    (!flower_patches || flower_patches.patches[1] === 0)
  ) {
    return [];
  }
  const chunk_ground = ground(seed, chunk_x, chunk_y, chunk_size);
  // Local cells already standing something on the ground
  const taken = new Set<string>();
  const min_x = chunk_x * chunk_size;
  const min_z = chunk_y * chunk_size;
  for (const tree of planChunkTrees(seed, chunk_x, chunk_y, chunk_size, ground)) {
    for (const { dx, dy, dz } of treeCells(tree)) {
      if (dy === 0) {
        taken.add(`${tree.trunk_x + dx - min_x},${tree.trunk_z + dz - min_z}`);
      }
    }
  }
  for (const boulder of planChunkBoulders(seed, chunk_x, chunk_y, chunk_size, ground)) {
    for (const { dx, dy, dz } of boulderCells(boulder)) {
      if (dy === 0) {
        taken.add(`${boulder.center_x + dx - min_x},${boulder.center_z + dz - min_z}`);
      }
    }
  }
  const decoration_seed = (seed + DECORATION_SEED_OFFSET) >>> 0;
  const plans: IDecorationPlan[] = [];
  const plant = (block_type: DecorationBlockType, local_x: number, local_z: number): void => {
    const key = `${local_x},${local_z}`;
    if (taken.has(key)) {
      return;
    }
    const x = chunk_x * chunk_size + local_x;
    const z = chunk_y * chunk_size + local_z;
    const cell_y = chunk_ground.restingCellY(x, z);
    if (cell_y === null) {
      return; // nothing grows here
    }
    taken.add(key);
    plans.push({ block_type, cell: [x, cell_y, z] });
  };
  DECORATION_ORDER.forEach((block_type: ScatteredDecorationBlockType): void => {
    const [min, max] = counts[block_type];
    if (max <= 0) {
      return;
    }
    // Salt every hash with the decoration kind so the kinds are decorrelated
    // from each other and from the tree hashes.
    const salt = (DECORATION_SALT_INDEX[block_type] + 1) * 101;
    const roll = hashLatticePoint(
      decoration_seed,
      chunk_x * 53 + salt,
      chunk_y * 59 - salt,
    );
    const count = min + Math.floor(roll * (max - min + 1));
    for (let i = 0; i < count; i++) {
      const hx = hashLatticePoint(
        decoration_seed,
        chunk_x * 37 + i * 5 + salt,
        chunk_y * 41 - i * 3 + salt,
      );
      const hz = hashLatticePoint(
        decoration_seed,
        chunk_y * 43 - i * 7 - salt,
        chunk_x * 47 + i * 11 - salt,
      );
      plant(block_type, Math.floor(hx * chunk_size), Math.floor(hz * chunk_size));
    }
  });
  // Then the flowers, a patch of one species at a time, from their own
  // stream so they never disturb the scattered kinds' rolls
  const flower_random = createSeededRandom(
    hashLatticeSeed((seed + FLOWER_PATCH_SEED_OFFSET) >>> 0, chunk_x, chunk_y),
  );
  for (const patch of planFlowerPatches(flower_patches, flower_random, chunk_size)) {
    for (const [local_x, local_z] of patch.cells) {
      plant(patch.block_type, local_x, local_z);
    }
  }
  return plans;
}
