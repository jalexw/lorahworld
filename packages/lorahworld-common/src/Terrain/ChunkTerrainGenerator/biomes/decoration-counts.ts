// decoration-counts.ts
//
// The scattered ground decorations as data: which non-solid, non-cubic
// block types the biome generator strews one by one, how many of each a
// chunk of every biome rolls, and the order they roll in (part of every
// world's seed). The flowers grow in patches instead (flower-patches.ts).
// The planner in decorations.ts walks these tables.

import type { BlockType } from "@/Blocks/BlockType";
import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import type { BiomeId } from "./biome-registry";

/** A block type the generator scatters one at a time on a chunk's surface. */
export type ScatteredDecorationBlockType = Extract<
  BlockType,
  | "TALL_GRASS"
  | "STONES"
  | "BUSH"
  | "BERRY_BUSH"
  | "DEAD_BUSH"
  | "FERN"
  | "MUSHROOM"
  | "PUMPKIN"
>;

/** A block type the generator may grow on a chunk's surface. */
export type DecorationBlockType = ScatteredDecorationBlockType | FlowerBlockType;

type DecorationCounts = Readonly<
  Record<ScatteredDecorationBlockType, readonly [min: number, max: number]>
>;

/** A chunk of a biome rolls none of a decoration. */
const NONE = [0, 0] as const satisfies readonly [number, number];

/** The biomes where nothing grows roll none of anything. */
const BARE_DECORATIONS: DecorationCounts = {
  TALL_GRASS: NONE,
  STONES: NONE,
  BUSH: NONE,
  BERRY_BUSH: NONE,
  DEAD_BUSH: NONE,
  FERN: NONE,
  MUSHROOM: NONE,
  PUMPKIN: NONE,
};

/**
 * How many of each scattered decoration a chunk of a biome rolls, as
 * inclusive [min, max] ranges. Exported so the wiki can quote them. Berry
 * bushes (the first food) grow wherever plain bushes do, rarer than them;
 * pumpkins only ripen in the autumn forests.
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
    STONES: [0, 1],
    BUSH: [1, 3],
    BERRY_BUSH: [0, 1],
  },
  forest: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [3, 6],
    STONES: [0, 2],
    BUSH: [2, 4],
    BERRY_BUSH: [0, 2],
    FERN: [1, 3],
    MUSHROOM: [0, 2],
  },
  cherry_grove: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [4, 8],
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
    DEAD_BUSH: [0, 2],
  },
  jungle: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [4, 8],
    BUSH: [3, 5],
    BERRY_BUSH: [1, 2],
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
  autumn_forest: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [2, 5],
    STONES: [0, 1],
    BUSH: [1, 2],
    BERRY_BUSH: [0, 1],
    FERN: [0, 2],
    MUSHROOM: [1, 2],
    PUMPKIN: [1, 3],
  },
  mountains: { ...BARE_DECORATIONS, STONES: [2, 4] },
  snowy_mountains: { ...BARE_DECORATIONS, STONES: [1, 3] },
};

/** The order the scattered kinds roll in (and claim their cells in). */
export const DECORATION_ORDER: readonly ScatteredDecorationBlockType[] = [
  "TALL_GRASS",
  "STONES",
  "BUSH",
  "BERRY_BUSH",
  "DEAD_BUSH",
  "FERN",
  "MUSHROOM",
  "PUMPKIN",
];

/**
 * The index each scattered kind salts its hashes with — and so part of
 * every world's seed. These are the kinds' places in the order they rolled
 * in back when the flowers were scattered among them (indices 1 and 5–9),
 * kept so that growing the flowers in patches left every tuft, stone and
 * bush where it was. A new scattered kind takes the next unused index (14).
 */
export const DECORATION_SALT_INDEX: Readonly<Record<ScatteredDecorationBlockType, number>> = {
  TALL_GRASS: 0,
  STONES: 2,
  BUSH: 3,
  BERRY_BUSH: 4,
  DEAD_BUSH: 10,
  FERN: 11,
  MUSHROOM: 12,
  PUMPKIN: 13,
};
