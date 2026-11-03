// chest-block-types.ts
//
// The container blocks: blocks that hold items (a type's
// `container_capacity`). Each one in the world carries its `contents` on
// its definition — a slot list like an inventory's, streamed with its chunk
// and persisted with its row — so a chest keeps what was put in it across a
// restart, and a loot chest in an abandoned castle is generated already
// full (see `@/Structures`). Moving items in and out is the `chestTransfer`
// request (`GameState/simulation/apply-chest-actions.ts`); breaking a chest
// spills what it held.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

/** How many slots a chest holds: two rows the width of the hotbar. */
export const CHEST_CAPACITY = 20 as const satisfies number;

/**
 * The container block types (the barrel, a smaller one, is a village
 * block — see `village-block-types.ts`).
 */
export const CONTAINER_BLOCK_TYPES = ["CHEST", "BARREL"] as const satisfies readonly BlockType[];

export type ContainerBlockType = (typeof CONTAINER_BLOCK_TYPES)[number];

export const CHEST_BLOCK_TYPE_DEFINITIONS: Record<"CHEST", IBlockTypeDefinition> = {
  CHEST: {
    block_type: "CHEST",
    display_name: "Chest",
    description:
      "An iron-banded oak chest with a latch on its lid. Right click to open it and store things away; break it and everything inside spills out.",
    shape: "chest",
    solid: true,
    material: "wood",
    hardness: 2,
    orientable: true,
    container_capacity: CHEST_CAPACITY,
  },
};
