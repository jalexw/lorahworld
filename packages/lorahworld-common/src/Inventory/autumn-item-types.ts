// autumn-item-types.ts
//
// The items of the autumn forests: one per autumn block — the maple and
// aspen logs, their scarlet and golden leaves, and the pumpkin — each a
// bulk-stacking building block that places its block on the grid and drops
// back when broken (see block-drops.ts). Their icons are rendered from the
// blocks' own recipes by the client's `scripts/render-item-icons.ts`.

import type { BlockType } from "@/Blocks/BlockType";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const AUTUMN_ITEM_TYPE_IDS = [
  "maple_log",
  "maple_leaves",
  "aspen_log",
  "aspen_leaves",
  "pumpkin",
] as const satisfies readonly ItemTypeId[];

export type AutumnItemTypeId = (typeof AUTUMN_ITEM_TYPE_IDS)[number];

function autumnItem(
  item_type_id: AutumnItemTypeId,
  block_type: BlockType,
  display_name: string,
  description: string,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type },
  };
}

export const AUTUMN_ITEM_TYPES: Record<AutumnItemTypeId, ItemTypeDefinition> = {
  maple_log: autumnItem(
    "maple_log",
    "MAPLE_LOG",
    "Maple Log",
    "A log of furrowed grey-brown maple bark around warm, honey-coloured wood.",
  ),
  maple_leaves: autumnItem(
    "maple_leaves",
    "MAPLE_LEAVES",
    "Maple Leaves",
    "A blaze of scarlet and orange maple leaves. Places as a canopy block you can walk through — autumn, wherever you want it.",
  ),
  aspen_log: autumnItem(
    "aspen_log",
    "ASPEN_LOG",
    "Aspen Log",
    "A straight aspen log: smooth greenish-white bark with dark knots like eyes, around pale wood.",
  ),
  aspen_leaves: autumnItem(
    "aspen_leaves",
    "ASPEN_LEAVES",
    "Aspen Leaves",
    "A spray of round aspen leaves turned gold. Places as a canopy block you can walk through.",
  ),
  pumpkin: autumnItem(
    "pumpkin",
    "PUMPKIN",
    "Pumpkin",
    "A plump orange pumpkin pulled from the floor of an autumn forest. Set it down on a doorstep, or line a path with them.",
  ),
};
