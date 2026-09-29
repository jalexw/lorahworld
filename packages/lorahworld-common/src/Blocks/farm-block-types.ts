// farm-block-types.ts
//
// The farming blocks, grouped like the flowers: the bee hive (found in
// the boughs of some trees, placeable anywhere) that fills with honey,
// tilled soil (what a hoe turns the ground into) and the wheat crop sown
// on it. How the hive fills and the wheat grows — the stages, the pace,
// what speeds them up and what a harvest yields — is the farming registry's
// (`@/Farming`); the block definitions here only say how many stages each
// growing block has, so the block schema can validate a block's stage.

import type { IBlockTypeDefinition } from "./BlockType";

export const FARM_BLOCK_TYPES = [
  "BEE_HIVE",
  "TILLED_SOIL",
  "WHEAT",
] as const satisfies readonly string[];

export type FarmBlockType = (typeof FARM_BLOCK_TYPES)[number];

export function isFarmBlockType(value: unknown): value is FarmBlockType {
  return (
    typeof value === "string" &&
    (FARM_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

/**
 * A bee hive's honey levels: empty, three stages of filling, full. Only a
 * full hive can be harvested (see `@/Farming`).
 */
export const BEE_HIVE_GROWTH_STAGES = 5 as const satisfies number;

/**
 * The wheat crop's stages: freshly sown sprouts, seedlings, young green
 * wheat, tall wheat turning gold, and ripe golden ears ready to harvest.
 */
export const WHEAT_GROWTH_STAGES = 5 as const satisfies number;

export const FARM_BLOCK_TYPE_DEFINITIONS: Record<FarmBlockType, IBlockTypeDefinition> = {
  // Non-solid like the leaves it hangs among: a wild hive is tucked under
  // a tree's canopy, and a solid block floating there would be an
  // invisible wall to the mobs' heightfield beneath it.
  BEE_HIVE: {
    block_type: "BEE_HIVE",
    display_name: "Bee Hive",
    description:
      "A papery nest of wax and wood humming with bees. The bees fly out to nearby flowers and fill it with honey — the more flowers, the faster. Right click a full hive (honey oozing from its entrance) to collect it.",
    shape: "cube",
    solid: false,
    material: "wood",
    hardness: 0.6,
    growth_stages: BEE_HIVE_GROWTH_STAGES,
  },
  TILLED_SOIL: {
    block_type: "TILLED_SOIL",
    display_name: "Tilled Soil",
    description:
      "Ground turned over into furrows with a hoe, ready for seeds. Breaking it lets the ground grass over again.",
    shape: "tilled_soil",
    solid: false,
    material: "earth",
    hardness: 0.4,
  },
  WHEAT: {
    block_type: "WHEAT",
    display_name: "Wheat",
    description:
      "A crop of wheat sown on tilled soil. It grows from green sprouts to golden ears, faster near water and in the rain. Right click it when ripe to harvest and replant, or break it for the grain and its seed.",
    shape: "crop",
    solid: false,
    material: "foliage",
    hardness: 0,
    growth_stages: WHEAT_GROWTH_STAGES,
  },
};
