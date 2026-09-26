// undergrowth-block-types.ts
//
// The undergrowth of the woods: ferns and mushrooms. Like the flowers, every
// one is a `cross`-shaped, non-solid, zero-hardness foliage decoration you
// walk through and brush aside, differing only in the sprite the client
// draws (see the client's `textures/undergrowth-sprites.ts`, which keys its
// sprite registry by these ids — a mushroom comes in more than one look).
// Grouped here so the forest floor is one list to extend: add the id to
// UNDERGROWTH_BLOCK_TYPES, its definition below, a sprite on the client and
// an item that plants it.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const UNDERGROWTH_BLOCK_TYPES = [
  "FERN",
  "MUSHROOM",
] as const satisfies readonly BlockType[];

export type UndergrowthBlockType = (typeof UNDERGROWTH_BLOCK_TYPES)[number];

export function isUndergrowthBlockType(
  block_type: BlockType,
): block_type is UndergrowthBlockType {
  return (UNDERGROWTH_BLOCK_TYPES as readonly BlockType[]).includes(block_type);
}

/** The shared bones of every undergrowth plant; only the words differ. */
function undergrowthDefinition(
  block_type: UndergrowthBlockType,
  display_name: string,
  description: string,
): IBlockTypeDefinition {
  return {
    block_type,
    display_name,
    description,
    shape: "cross",
    solid: false,
    material: "foliage",
    hardness: 0,
  };
}

export const UNDERGROWTH_BLOCK_TYPE_DEFINITIONS: Record<
  UndergrowthBlockType,
  IBlockTypeDefinition
> = {
  FERN: undergrowthDefinition(
    "FERN",
    "Fern",
    "A spray of feathery fronds unfurling from the shade of the forest, jungle and taiga floors. Walk straight through it.",
  ),
  MUSHROOM: undergrowthDefinition(
    "MUSHROOM",
    "Mushroom",
    "A toadstool pushing up through the leaf litter of damp and gloomy woods — a red cap flecked with white, or a plain brown one.",
  ),
};
