// bird-nest-block-types.ts
//
// The bird's nest: a bowl of woven twigs and moss sitting on a bough in a
// tree's crown — found wild in the woods' trees (some tree kinds carry
// one, see the biome generators' `bird-nests.ts`) and placeable anywhere.
// Songbirds come home to the nests near them at dusk (the client's birds,
// `game/world/birds/`). Non-solid like the leaves it sits on: a solid
// block perched in a canopy would be a ledge for the mobs' heightfield.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const BIRD_NEST_BLOCK_TYPES = ["BIRD_NEST"] as const satisfies readonly BlockType[];

export type BirdNestBlockType = (typeof BIRD_NEST_BLOCK_TYPES)[number];

export function isBirdNestBlockType(value: unknown): value is BirdNestBlockType {
  return (
    typeof value === "string" &&
    (BIRD_NEST_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

/** Bare-hand seconds to pull a nest apart: twigs, so quicker than a log. */
export const BIRD_NEST_HARDNESS = 0.4 as const satisfies number;

export const BIRD_NEST_BLOCK_TYPE_DEFINITIONS: Record<BirdNestBlockType, IBlockTypeDefinition> = {
  BIRD_NEST: {
    block_type: "BIRD_NEST",
    display_name: "Bird's Nest",
    description:
      "A bowl of woven twigs lined with moss, sitting on a bough in a tree's crown. Songbirds come home to the nests near them at dusk. Pulling one apart sometimes leaves a stick in your hand.",
    shape: "nest",
    solid: false,
    material: "foliage",
    hardness: BIRD_NEST_HARDNESS,
  },
};
