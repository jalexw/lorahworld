// flower-patches.ts
//
// The flowers as data: where the other decorations are scattered one by one
// (decoration-counts.ts), flowers grow in patches — each patch one species,
// clumped round its own centre — so a meadow reads as drifts of daisies
// beside a bed of poppies rather than a confetti of every colour at once.
// Every biome that grows flowers names how many patches a chunk rolls, how
// many flowers make a patch and which flowers a patch may be; the planner
// in flower-patch-plan.ts walks these tables.

import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import type { BiomeId } from "./biome-registry";

/** A flower a biome's patches may be, and how often relative to the others. */
export interface IWeightedFlower {
  readonly block_type: FlowerBlockType;
  readonly weight: number;
}

/** How a biome's chunks grow their flowers. */
export interface IFlowerPatchRoll {
  /** How many patches a chunk rolls, inclusive. */
  readonly patches: readonly [min: number, max: number];
  /** How many flowers a patch tries to plant, inclusive. */
  readonly size: readonly [min: number, max: number];
  /** Which flower each patch is, by weight (one species per patch). */
  readonly flowers: readonly IWeightedFlower[];
}

/**
 * How far (Chebyshev, in cells) a patch's flowers stray from its centre:
 * a patch covers at most a 5×5 square, and clumps towards the middle.
 */
export const FLOWER_PATCH_RADIUS = 2 as const satisfies number;

/**
 * Each biome's flower patches, or `null` where no flower grows (water,
 * beaches and deserts). Exported so the wiki and the tests can quote them.
 * The plains are the great meadows; forests grow bluebells and lilies in
 * their shade, the jungle orchids, the dead forest its nightshade, and the
 * cold lands — tundra, taiga and the mountain tops — the hardy edelweiss,
 * and the autumn forest the last blooms of the year: cornflower-blue asters,
 * dandelion-gold goldenrod and a few late sunflowers.
 */
export const BIOME_FLOWER_PATCHES: Record<BiomeId, IFlowerPatchRoll | null> = {
  ocean: null,
  frozen_ocean: null,
  beach: null,
  stony_shore: null,
  desert: null,
  plains: {
    patches: [1, 3],
    size: [3, 6],
    flowers: [
      { block_type: "FLOWER", weight: 3 },
      { block_type: "DAISY", weight: 3 },
      { block_type: "DANDELION", weight: 3 },
      { block_type: "TULIP", weight: 2 },
      { block_type: "POPPY", weight: 2 },
      { block_type: "CORNFLOWER", weight: 2 },
      { block_type: "SUNFLOWER", weight: 1 },
      { block_type: "ROSE", weight: 1 },
      { block_type: "LAVENDER", weight: 1 },
    ],
  },
  forest: {
    patches: [0, 2],
    size: [3, 5],
    flowers: [
      { block_type: "BLUEBELL", weight: 4 },
      { block_type: "LILY", weight: 2 },
      { block_type: "FLOWER", weight: 1 },
      { block_type: "DAISY", weight: 1 },
    ],
  },
  cherry_grove: {
    patches: [1, 3],
    size: [3, 6],
    flowers: [
      { block_type: "TULIP", weight: 3 },
      { block_type: "FLOWER", weight: 2 },
      { block_type: "DAISY", weight: 2 },
      { block_type: "LAVENDER", weight: 2 },
      { block_type: "LILY", weight: 1 },
    ],
  },
  dead_forest: {
    patches: [0, 1],
    size: [2, 4],
    flowers: [{ block_type: "NIGHTSHADE", weight: 1 }],
  },
  savanna: {
    patches: [0, 1],
    size: [2, 4],
    flowers: [
      { block_type: "SUNFLOWER", weight: 2 },
      { block_type: "POPPY", weight: 2 },
      { block_type: "DANDELION", weight: 1 },
    ],
  },
  jungle: {
    patches: [1, 2],
    size: [3, 5],
    flowers: [
      { block_type: "ORCHID", weight: 3 },
      { block_type: "FLOWER", weight: 1 },
      { block_type: "TULIP", weight: 1 },
    ],
  },
  tundra: {
    patches: [0, 1],
    size: [2, 4],
    flowers: [{ block_type: "EDELWEISS", weight: 1 }],
  },
  taiga: {
    patches: [0, 1],
    size: [2, 4],
    flowers: [
      { block_type: "EDELWEISS", weight: 1 },
      { block_type: "BLUEBELL", weight: 1 },
    ],
  },
  autumn_forest: {
    patches: [0, 2],
    size: [2, 4],
    flowers: [
      { block_type: "CORNFLOWER", weight: 2 },
      { block_type: "DANDELION", weight: 2 },
      { block_type: "SUNFLOWER", weight: 1 },
    ],
  },
  mountains: {
    patches: [0, 1],
    size: [2, 3],
    flowers: [{ block_type: "EDELWEISS", weight: 1 }],
  },
  snowy_mountains: {
    patches: [0, 1],
    size: [1, 3],
    flowers: [{ block_type: "EDELWEISS", weight: 1 }],
  },
};

/** The biomes whose patches may be this flower (the wiki's "grows in"). */
export function listBiomesGrowingFlower(block_type: FlowerBlockType): BiomeId[] {
  return (Object.keys(BIOME_FLOWER_PATCHES) as BiomeId[]).filter((biome) =>
    BIOME_FLOWER_PATCHES[biome]?.flowers.some((flower) => flower.block_type === block_type),
  );
}
