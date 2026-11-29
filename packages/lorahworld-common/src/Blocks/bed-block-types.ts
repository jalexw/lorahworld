// bed-block-types.ts
//
// The bed: a snug oak bed with a woollen mattress, a plump pillow at its
// head and a warm red blanket turned down over it (shape `bed`). Right
// click one within reach and it becomes your spawn point in that world
// (`sleepInBed`, see `GameState/simulation/spawn-points/`): when you die there,
// or arrive with nowhere else to be, you wake beside it rather than at the
// world's spawn — for as long as it stands. Non-solid furniture like the
// table and chair, ground-hugging (`ground-cover.ts`) and orientable: its
// foot is turned towards whoever set it down, its headboard away. It drops
// itself; its item lives in `../Inventory/wool-item-types.ts` and its
// recipe — wool over planks, at a workbench — in
// `../Crafting/recipes/wool-recipes.ts`.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";
import { FURNITURE_HARDNESS } from "./village-block-types";

export const BED_BLOCK_TYPES = ["BED"] as const satisfies readonly BlockType[];

export type BedBlockType = (typeof BED_BLOCK_TYPES)[number];

/** Whether a block is a bed — one a player can make their spawn point. */
export function isBedBlockType(value: unknown): value is BedBlockType {
  return typeof value === "string" && (BED_BLOCK_TYPES as readonly string[]).includes(value);
}

export const BED_BLOCK_TYPE_DEFINITIONS: Record<BedBlockType, IBlockTypeDefinition> = {
  BED: {
    block_type: "BED",
    display_name: "Bed",
    description:
      "A snug oak bed with a woollen mattress, a plump pillow and a warm red blanket turned down. Right click it to make it your spawn point in this world.",
    shape: "bed",
    solid: false,
    material: "wood",
    hardness: FURNITURE_HARDNESS,
    orientable: true,
  },
};
