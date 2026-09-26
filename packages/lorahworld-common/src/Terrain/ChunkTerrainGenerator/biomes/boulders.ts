// boulders.ts
//
// Where a chunk's boulders lie. Like the trees they rest only on flat land
// (a boulder on a ramp would hang off the slope), never on the spawn plaza,
// and keep BOULDER_MAX_RADIUS cells from every chunk edge so generation
// stays per-chunk independent. A boulder that would run into one of the
// chunk's trees (a trunk, a root, a low bough) or an earlier boulder is not
// laid, so everything the planner returns is built as planned.

import { blockCellIndexAtSurface, blockCellKey, type BlockCellKey } from "@/Blocks/Block";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import { hashLatticePoint } from "../noise";
import { createSeededRandom, hashLatticeSeed, integerInRange } from "../seeded-random";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { BOULDER_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { BIOME_BOULDER_ROLLS, type IBiomeBoulderRoll } from "./boulder-kinds";
import {
  BOULDER_MAX_RADIUS,
  BOULDER_MIN_HEIGHT,
  boulderBlocks,
  type IBoulderPlan,
} from "./boulder-shape";
import { describeBiomeChunkSurface } from "./surface";
import { planChunkTrees } from "./trees";
import { treeBlocks } from "./tree-shapes";

/**
 * How many boulders a roll of `roll` in [0, 1) lays: none when the roll
 * misses the biome's chance, otherwise the roll (rescaled to the chance)
 * spread uniformly over the inclusive count range.
 */
export function boulderCountForRoll(
  boulders: IBiomeBoulderRoll | null,
  roll: number,
): number {
  if (!boulders || roll >= boulders.chance) {
    return 0;
  }
  return integerInRange(boulders.count, roll / boulders.chance);
}

/** Deterministic boulder plans for a chunk, clear of its trees and of each other. */
export function planChunkBoulders(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IBoulderPlan[] {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return [];
  }
  const roll = BIOME_BOULDER_ROLLS[chunkBiome(seed, chunk_x, chunk_y)];
  const boulder_seed = (seed + BOULDER_SEED_OFFSET) >>> 0;
  const count = boulderCountForRoll(
    roll,
    hashLatticePoint(boulder_seed, chunk_x, chunk_y),
  );
  const span = chunk_size - BOULDER_MAX_RADIUS * 2;
  if (!roll || count === 0 || span <= 0) {
    return [];
  }
  const surface = describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
  if (surface.geometry_type !== "flat") {
    return [];
  }
  const base_y = blockCellIndexAtSurface(
    biomeChunkHeightLevel(seed, chunk_x, chunk_y) * TERRAIN_HEIGHT_STEP,
  );
  const occupied = new Set<BlockCellKey>();
  for (const tree of planChunkTrees(seed, chunk_x, chunk_y, chunk_size)) {
    for (const { position: [x, y, z] } of treeBlocks(tree)) {
      occupied.add(blockCellKey(x, y, z));
    }
  }
  const plans: IBoulderPlan[] = [];
  for (let i = 0; i < count; i++) {
    const hx = hashLatticePoint(boulder_seed, chunk_x * 61 + i * 7, chunk_y * 67 - i * 3);
    const hz = hashLatticePoint(boulder_seed, chunk_y * 71 - i * 5, chunk_x * 73 + i * 11);
    const random = createSeededRandom(
      hashLatticeSeed(boulder_seed, chunk_x * 79 + i * 13, chunk_y * 83 - i * 17),
    );
    const radius_x = integerInRange([1, BOULDER_MAX_RADIUS], random());
    const radius_z = integerInRange([1, BOULDER_MAX_RADIUS], random());
    const plan: IBoulderPlan = {
      kind: roll.kind,
      center_x: chunk_x * chunk_size + BOULDER_MAX_RADIUS + Math.floor(hx * span),
      center_z: chunk_y * chunk_size + BOULDER_MAX_RADIUS + Math.floor(hz * span),
      base_y,
      radius_x,
      radius_z,
      height: integerInRange(
        [BOULDER_MIN_HEIGHT, Math.min(radius_x, radius_z) + 1],
        random(),
      ),
      seed: Math.floor(random() * 4294967296) >>> 0,
    };
    const keys = boulderBlocks(plan).map(({ position: [x, y, z] }) =>
      blockCellKey(x, y, z),
    );
    if (keys.some((key) => occupied.has(key))) {
      continue; // it would run into a tree or another boulder
    }
    for (const key of keys) {
      occupied.add(key);
    }
    plans.push(plan);
  }
  return plans;
}
