// decoration-counts.ts
//
// The ground decorations as data: which non-solid, non-cubic block types
// the biome generator scatters, how many of each a chunk of every biome
// rolls, and the order they roll in (part of every world's seed). The
// planner in decorations.ts walks these tables.

import type { BlockType } from "@/Blocks/BlockType";
import type { BiomeId } from "./biome-registry";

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
  | "FERN"
  | "MUSHROOM"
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
  FERN: NONE,
  MUSHROOM: NONE,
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
    FERN: [1, 3],
    MUSHROOM: [0, 2],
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
  dead_forest: {
    ...BARE_DECORATIONS,
    STONES: [1, 3],
    DEAD_BUSH: [2, 5],
    MUSHROOM: [1, 3],
  },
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
    FERN: [2, 4],
  },
  tundra: { ...BARE_DECORATIONS, STONES: [1, 3], DEAD_BUSH: [0, 2] },
  taiga: {
    ...BARE_DECORATIONS,
    STONES: [0, 2],
    BUSH: [1, 2],
    BERRY_BUSH: [0, 1],
    FERN: [0, 2],
    MUSHROOM: [0, 1],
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
  "FERN",
  "MUSHROOM",
];
