// trees.ts
//
// Where the trees (and cactus columns) of a chunk stand. Trees only grow on
// flat chunks (ramps would leave trunks floating off the slope), and trunks
// stay TREE_CHUNK_EDGE_MARGIN cells from every chunk edge so no canopy
// crosses into a neighbouring chunk — chunk generation stays independent.

import { blockCellIndexAtSurface } from "@/Blocks/Block";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import { hashLatticePoint } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { TREE_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { BIOME_DEFINITIONS, type IBiomeTreeRoll } from "./biome-registry";
import type { IBiomeNoiseTuning } from "./noise-tuning";
import { describeBiomeChunkSurface } from "./surface";
import {
  getTreeKindDefinition,
  TREE_CHUNK_EDGE_MARGIN,
  type ITreePlan,
} from "./tree-shapes";

/**
 * How many trees a roll of `roll` in [0, 1) grows: none when the roll
 * misses the biome's chance, otherwise the roll (rescaled to the chance)
 * spread uniformly over the inclusive count range.
 */
export function treeCountForRoll(
  trees: IBiomeTreeRoll | null,
  roll: number,
): number {
  if (!trees || roll >= trees.chance) {
    return 0;
  }
  const [min, max] = trees.count;
  return min + Math.floor((roll / trees.chance) * (max - min + 1));
}

/** How many trees a chunk gets (0 in treeless biomes and on the spawn plaza). */
export function treeCountForChunk(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): number {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return 0;
  }
  const biome = BIOME_DEFINITIONS[chunkBiome(seed, chunk_x, chunk_y, tuning)];
  const roll = hashLatticePoint(
    (seed + TREE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
  );
  return treeCountForRoll(biome.trees, roll);
}

/**
 * Deterministic tree plans for a chunk, of the biome's tree kind, rooted on
 * the chunk's surface.
 */
export function planChunkTrees(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  tuning: IBiomeNoiseTuning,
): ITreePlan[] {
  const count = treeCountForChunk(seed, chunk_x, chunk_y, tuning);
  if (count === 0) {
    return [];
  }
  const trees =
    BIOME_DEFINITIONS[chunkBiome(seed, chunk_x, chunk_y, tuning)].trees;
  if (!trees) {
    return [];
  }
  const surface = describeBiomeChunkSurface(
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    tuning,
  );
  if (surface.geometry_type !== "flat") {
    return [];
  }
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y, tuning);
  const [min_height, max_height] = getTreeKindDefinition(trees.kind).trunk_height;
  const margin = TREE_CHUNK_EDGE_MARGIN;
  const span = chunk_size - margin * 2;
  if (span <= 0) {
    return [];
  }
  const tree_seed = (seed + TREE_SEED_OFFSET) >>> 0;
  const plans: ITreePlan[] = [];
  const taken = new Set<string>();
  for (let i = 0; i < count; i++) {
    // Salt the lattice hash per tree with coordinates far from any real
    // chunk so plans stay decorrelated but deterministic.
    const hx = hashLatticePoint(tree_seed, chunk_x * 31 + i, chunk_y * 17 - i);
    const hz = hashLatticePoint(tree_seed, chunk_y * 13 - i, chunk_x * 29 + i);
    const local_x = margin + Math.floor(hx * span);
    const local_z = margin + Math.floor(hz * span);
    const key = `${local_x},${local_z}`;
    if (taken.has(key)) {
      continue; // two trees rolled the same cell; keep just one
    }
    taken.add(key);
    const hh = hashLatticePoint(tree_seed, chunk_x * 7 + i * 3, chunk_y * 11 + i);
    plans.push({
      kind: trees.kind,
      trunk_x: chunk_x * chunk_size + local_x,
      trunk_z: chunk_y * chunk_size + local_z,
      // Root the trunk in the lattice cell resting on the chunk's surface
      base_y: blockCellIndexAtSurface(level * TERRAIN_HEIGHT_STEP),
      trunk_height:
        min_height + Math.floor(hh * (max_height - min_height + 1)),
    });
  }
  return plans;
}
