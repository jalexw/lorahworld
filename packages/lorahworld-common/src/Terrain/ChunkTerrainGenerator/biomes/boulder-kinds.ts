// boulder-kinds.ts
//
// The boulders as data: what each kind of boulder is made of (a body
// block, and an accent that grows over its top and sides — moss in the
// damp woods, a cap of snow in the cold), and how often each biome rolls
// them per chunk. The shapes themselves are rolled per boulder in
// `boulder-shape.ts`; `boulders.ts` places them.

import type { BlockType } from "@/Blocks/BlockType";
import type { BiomeId } from "./biome-registry";

export const BOULDER_KINDS = [
  "stone",
  "mossy",
  "sandstone",
  "snowy",
] as const satisfies readonly string[];

export type BoulderKind = (typeof BOULDER_KINDS)[number];

/** A block that grows over a boulder's exposed cells. */
export interface IBoulderAccent {
  readonly block: BlockType;
  /** Chance each top cell (nothing above it) is the accent. */
  readonly top_chance: number;
  /** Chance each other cell is the accent. */
  readonly side_chance: number;
}

export interface IBoulderKindDefinition {
  readonly kind: BoulderKind;
  readonly display_name: string;
  readonly body_block: BlockType;
  readonly accent: IBoulderAccent | null;
}

export const BOULDER_KIND_DEFINITIONS: Record<BoulderKind, IBoulderKindDefinition> = {
  stone: {
    kind: "stone",
    display_name: "Stone boulder",
    body_block: "STONE",
    accent: null,
  },
  mossy: {
    kind: "mossy",
    display_name: "Mossy boulder",
    body_block: "STONE",
    accent: { block: "MOSSY_STONE", top_chance: 0.8, side_chance: 0.25 },
  },
  sandstone: {
    kind: "sandstone",
    display_name: "Sandstone boulder",
    body_block: "SANDSTONE",
    accent: null,
  },
  snowy: {
    kind: "snowy",
    display_name: "Snow-capped boulder",
    body_block: "STONE",
    accent: { block: "SNOW", top_chance: 0.9, side_chance: 0 },
  },
};

/** How a biome rolls its boulders per chunk (see `boulders.ts`). */
export interface IBiomeBoulderRoll {
  readonly kind: BoulderKind;
  /** Probability in (0, 1] that a chunk has any boulders at all. */
  readonly chance: number;
  /** Inclusive count range for a chunk that does. */
  readonly count: readonly [min: number, max: number];
}

/**
 * Which boulders each biome strews about and how often. Water grows none;
 * the rocky and barren lands the most.
 */
export const BIOME_BOULDER_ROLLS: Record<BiomeId, IBiomeBoulderRoll | null> = {
  ocean: null,
  frozen_ocean: null,
  beach: { kind: "sandstone", chance: 0.12, count: [1, 1] },
  stony_shore: { kind: "stone", chance: 0.3, count: [1, 2] },
  desert: { kind: "sandstone", chance: 0.25, count: [1, 2] },
  plains: { kind: "stone", chance: 0.12, count: [1, 1] },
  forest: { kind: "mossy", chance: 0.3, count: [1, 1] },
  cherry_grove: { kind: "mossy", chance: 0.12, count: [1, 1] },
  dead_forest: { kind: "stone", chance: 0.3, count: [1, 2] },
  savanna: { kind: "sandstone", chance: 0.25, count: [1, 1] },
  jungle: { kind: "mossy", chance: 0.25, count: [1, 1] },
  tundra: { kind: "snowy", chance: 0.35, count: [1, 2] },
  taiga: { kind: "snowy", chance: 0.3, count: [1, 1] },
  autumn_forest: { kind: "mossy", chance: 0.2, count: [1, 1] },
  mountains: { kind: "stone", chance: 0.5, count: [1, 2] },
  snowy_mountains: { kind: "snowy", chance: 0.45, count: [1, 2] },
};

/** The biomes that strew a kind of boulder (for the wiki). */
export function listBiomesWithBoulderKind(kind: BoulderKind): BiomeId[] {
  return (Object.keys(BIOME_BOULDER_ROLLS) as BiomeId[]).filter(
    (biome) => BIOME_BOULDER_ROLLS[biome]?.kind === kind,
  );
}
