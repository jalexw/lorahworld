// decorations.ts
//
// The ground decorations — non-solid, non-cubic blocks (TALL_GRASS tufts,
// the flowers, STONES, BUSHes and BERRY_BUSHes, DEAD_BUSHes) — scattered
// across flat land chunks with a per-biome mix.

import { blockCellIndexAtSurface, type BlockCellPosition } from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import { hashLatticePoint } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { DECORATION_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import type { BiomeId } from "./biome-registry";
import type { IBiomeNoiseTuning } from "./noise-tuning";
import { describeBiomeChunkSurface } from "./surface";
import { planChunkTrees } from "./trees";

/** A block type the generator may scatter on a chunk's surface. */
export type DecorationBlockType = Extract<
  BlockType,
  | "TALL_GRASS"
  | "FLOWER"
  | "STONES"
  | "BUSH"
  | "BERRY_BUSH"
  | "ROSE"
  | "TULIP"
  | "SUNFLOWER"
  | "DAISY"
  | "BLUEBELL"
  | "DEAD_BUSH"
>;

type DecorationCounts = Readonly<
  Record<DecorationBlockType, readonly [min: number, max: number]>
>;

/** A chunk of a biome rolls none of a decoration. */
const NONE = [0, 0] as const satisfies readonly [number, number];

/** The biomes where nothing grows roll none of anything. */
const BARE_DECORATIONS: DecorationCounts = {
  TALL_GRASS: NONE,
  FLOWER: NONE,
  STONES: NONE,
  BUSH: NONE,
  BERRY_BUSH: NONE,
  ROSE: NONE,
  TULIP: NONE,
  SUNFLOWER: NONE,
  DAISY: NONE,
  BLUEBELL: NONE,
  DEAD_BUSH: NONE,
};

/**
 * How many of each decoration a chunk of a biome rolls, as inclusive
 * [min, max] ranges. Exported so the wiki can quote them. Berry bushes (the
 * first food) grow wherever plain bushes do, rarer than them.
 */
export const BIOME_DECORATION_COUNTS: Record<BiomeId, DecorationCounts> = {
  ocean: BARE_DECORATIONS,
  frozen_ocean: BARE_DECORATIONS,
  beach: { ...BARE_DECORATIONS, STONES: [0, 2] },
  stony_shore: { ...BARE_DECORATIONS, STONES: [1, 3] },
  desert: { ...BARE_DECORATIONS, STONES: [0, 2], DEAD_BUSH: [0, 2] },
  plains: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [6, 10],
    FLOWER: [1, 3],
    STONES: [0, 1],
    BUSH: [1, 3],
    BERRY_BUSH: [0, 1],
    ROSE: [0, 1],
    TULIP: [0, 2],
    SUNFLOWER: [0, 1],
    DAISY: [1, 2],
  },
  forest: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [3, 6],
    FLOWER: [0, 2],
    STONES: [0, 2],
    BUSH: [2, 4],
    BERRY_BUSH: [0, 2],
    DAISY: [0, 1],
    BLUEBELL: [1, 3],
  },
  cherry_grove: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [4, 8],
    FLOWER: [1, 3],
    TULIP: [0, 2],
    DAISY: [0, 2],
    BUSH: [0, 2],
    BERRY_BUSH: [0, 1],
  },
  dead_forest: { ...BARE_DECORATIONS, STONES: [1, 3], DEAD_BUSH: [2, 5] },
  savanna: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [4, 8],
    STONES: [0, 1],
    BUSH: [0, 2],
    BERRY_BUSH: [0, 1],
    SUNFLOWER: [0, 1],
    DEAD_BUSH: [0, 2],
  },
  jungle: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [4, 8],
    FLOWER: [1, 3],
    BUSH: [3, 5],
    BERRY_BUSH: [1, 2],
    TULIP: [0, 1],
  },
  tundra: { ...BARE_DECORATIONS, STONES: [1, 3], DEAD_BUSH: [0, 2] },
  taiga: {
    ...BARE_DECORATIONS,
    STONES: [0, 2],
    BUSH: [1, 2],
    BERRY_BUSH: [0, 1],
  },
  mountains: { ...BARE_DECORATIONS, STONES: [2, 4] },
  snowy_mountains: { ...BARE_DECORATIONS, STONES: [1, 3] },
};

/**
 * The order the kinds roll in — and, since each kind's hashes are salted by
 * its index here, part of a world's seed: newer kinds are appended so that
 * adding them leaves every previously generated tuft, stone and bush
 * exactly where it was.
 */
export const DECORATION_ORDER: readonly DecorationBlockType[] = [
  "TALL_GRASS",
  "FLOWER",
  "STONES",
  "BUSH",
  "BERRY_BUSH",
  "ROSE",
  "TULIP",
  "SUNFLOWER",
  "DAISY",
  "BLUEBELL",
  "DEAD_BUSH",
];

export interface IDecorationPlan {
  block_type: DecorationBlockType;
  /** Lattice cell resting on the chunk's surface. */
  cell: BlockCellPosition;
}

/**
 * Deterministic ground decoration plans for a chunk per
 * {@link BIOME_DECORATION_COUNTS}. Like trees they never grow on ramps (a
 * tuft would float off the slope) or on the spawn plaza, and a cell already
 * rooting a tree trunk is skipped. Every cell lies inside the chunk, so
 * generation stays per-chunk independent; two decorations rolling the same
 * cell keep only the first.
 */
export function planChunkDecorations(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  tuning: IBiomeNoiseTuning,
): IDecorationPlan[] {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return [];
  }
  const biome = chunkBiome(seed, chunk_x, chunk_y, tuning);
  const counts = BIOME_DECORATION_COUNTS[biome];
  if (DECORATION_ORDER.every((kind) => counts[kind][1] === 0)) {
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
  const surface_cell_y = blockCellIndexAtSurface(level * TERRAIN_HEIGHT_STEP);
  const taken = new Set<string>();
  for (const tree of planChunkTrees(
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    tuning,
  )) {
    taken.add(`${tree.trunk_x - chunk_x * chunk_size},${tree.trunk_z - chunk_y * chunk_size}`);
  }
  const decoration_seed = (seed + DECORATION_SEED_OFFSET) >>> 0;
  const plans: IDecorationPlan[] = [];
  DECORATION_ORDER.forEach((block_type, kind_index): void => {
    const [min, max] = counts[block_type];
    if (max <= 0) {
      return;
    }
    // Salt every hash with the decoration kind so the kinds are decorrelated
    // from each other and from the tree hashes.
    const salt = (kind_index + 1) * 101;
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
      const local_x = Math.floor(hx * chunk_size);
      const local_z = Math.floor(hz * chunk_size);
      const key = `${local_x},${local_z}`;
      if (taken.has(key)) {
        continue;
      }
      taken.add(key);
      plans.push({
        block_type,
        cell: [
          chunk_x * chunk_size + local_x,
          surface_cell_y,
          chunk_y * chunk_size + local_z,
        ],
      });
    }
  });
  return plans;
}
