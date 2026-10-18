// trees.ts
//
// Where the trees (and cactus columns) of a chunk stand, and which kind and
// variant each one is. Trees only grow where the chunk's ground lets every
// one of their wooden feet stand (on biome_v1's terraces, flat chunks only:
// ramps would leave trunks floating off the slope; on smooth ground, dry
// columns level enough), rooted in the cell of the lowest of them so no
// root floats over a dip, and every trunk keeps at least its
// variant's reach from each chunk edge so no stem, root or canopy crosses
// into a neighbouring chunk — chunk generation stays independent. Two trees
// never share a column of wood: a tree whose trunk, stems or roots would
// stand where an earlier one's do is not planted.

import { hashLatticePoint } from "../noise";
import { hashLatticeSeed, integerInRange, pickWeighted } from "../seeded-random";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { TREE_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import { BIOME_DEFINITIONS, type BiomeId, type IBiomeTreeRoll } from "./biome-registry";
import { terracedBiomeChunkGround, type TBiomeChunkGround } from "./chunk-ground";
import {
  getTreeKindDefinition,
  treeCells,
  treeVariantEdgeMargin,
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
  biome_id: BiomeId = chunkBiome(seed, chunk_x, chunk_y),
): number {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return 0;
  }
  const biome = BIOME_DEFINITIONS[biome_id];
  const roll = hashLatticePoint(
    (seed + TREE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
  );
  return treeCountForRoll(biome.trees, roll);
}

/**
 * The most a tree's wooden feet may differ in the cells they rest in: on
 * ground any less even, the uphill feet would be buried deep.
 */
const TREE_MAX_FOOTING_STEP = 1;

/**
 * Deterministic tree plans for a chunk, each of one of the biome's tree
 * kinds (rolled by weight) and one of that kind's variants (likewise),
 * rooted on the chunk's ground.
 */
export function planChunkTrees(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: TBiomeChunkGround = terracedBiomeChunkGround,
): ITreePlan[] {
  const chunk_ground = ground(seed, chunk_x, chunk_y, chunk_size);
  const count = treeCountForChunk(seed, chunk_x, chunk_y, chunk_ground.biome);
  if (count === 0) {
    return [];
  }
  const trees = BIOME_DEFINITIONS[chunk_ground.biome].trees;
  if (!trees) {
    return [];
  }
  const tree_seed = (seed + TREE_SEED_OFFSET) >>> 0;
  const plans: ITreePlan[] = [];
  // World (x, z) columns already holding an earlier tree's wood
  const wood_columns = new Set<string>();
  for (let i = 0; i < count; i++) {
    // Salt the lattice hash per tree with coordinates far from any real
    // chunk so plans stay decorrelated but deterministic. The position and
    // height hashes are the ones trees have always used, so a classic
    // variant stands exactly where its tree always stood.
    const hx = hashLatticePoint(tree_seed, chunk_x * 31 + i, chunk_y * 17 - i);
    const hz = hashLatticePoint(tree_seed, chunk_y * 13 - i, chunk_x * 29 + i);
    const hh = hashLatticePoint(tree_seed, chunk_x * 7 + i * 3, chunk_y * 11 + i);
    const { kind } = pickWeighted(
      trees.kinds,
      hashLatticePoint(tree_seed, chunk_x * 19 + i * 7, chunk_y * 23 - i * 5),
    );
    const variant = pickWeighted(
      getTreeKindDefinition(kind).variants,
      hashLatticePoint(tree_seed, chunk_y * 37 + i * 13, chunk_x * 41 - i * 11),
    );
    // A tree that reaches further stands further in from the chunk edges
    const margin = treeVariantEdgeMargin(variant);
    const span = chunk_size - margin * 2;
    if (span <= 0) {
      continue; // the chunk is too small for this tree
    }
    const plan: ITreePlan = {
      kind,
      variant: variant.id,
      trunk_x: chunk_x * chunk_size + margin + Math.floor(hx * span),
      trunk_z: chunk_y * chunk_size + margin + Math.floor(hz * span),
      base_y: 0,
      trunk_height: integerInRange(variant.trunk_height, hh),
      seed: hashLatticeSeed(tree_seed, chunk_x * 43 + i * 17, chunk_y * 47 - i * 19),
    };
    // Root the tree in the lattice cell resting on the ground under its
    // lowest wooden foot (the shape is drawn relative to the base, so where
    // the base lies does not change it)
    const footing: (number | null)[] = treeCells(plan)
      .filter((cell) => cell.dy === 0)
      .map(({ dx, dz }) => chunk_ground.restingCellY(plan.trunk_x + dx, plan.trunk_z + dz));
    if (footing.length === 0 || footing.some((cell_y) => cell_y === null)) {
      continue; // a foot would stand in the water, on a slope or off the terraces' flats
    }
    const footing_cells = footing as number[];
    plan.base_y = Math.min(...footing_cells);
    if (Math.max(...footing_cells) - plan.base_y > TREE_MAX_FOOTING_STEP) {
      continue; // the ground is too uneven under it
    }
    const columns = new Set(
      treeCells(plan)
        .filter((cell) => cell.part === "trunk")
        .map(({ dx, dz }) => `${plan.trunk_x + dx},${plan.trunk_z + dz}`),
    );
    if ([...columns].some((column) => wood_columns.has(column))) {
      continue; // it would grow into an earlier tree's wood; keep just that one
    }
    for (const column of columns) {
      wood_columns.add(column);
    }
    plans.push(plan);
  }
  return plans;
}
