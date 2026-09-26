// undergrowth-item-types.ts
//
// The undergrowth items: one per undergrowth block type (the fern and the
// mushroom), each a bulk-stacking decoration that plants its block on the
// grid and drops back when picked (see block-drops.ts). Their icons are the
// sprites themselves, rendered by the client's `scripts/render-item-icons.ts`.

import type { UndergrowthBlockType } from "@/Blocks/undergrowth-block-types";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const UNDERGROWTH_ITEM_TYPE_IDS = [
  "fern",
  "mushroom",
] as const satisfies readonly ItemTypeId[];

export type UndergrowthItemTypeId = (typeof UNDERGROWTH_ITEM_TYPE_IDS)[number];

function undergrowthItem(
  item_type_id: UndergrowthItemTypeId,
  block_type: UndergrowthBlockType,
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

export const UNDERGROWTH_ITEM_TYPES: Record<
  UndergrowthItemTypeId,
  ItemTypeDefinition
> = {
  fern: undergrowthItem(
    "fern",
    "FERN",
    "Fern",
    "A fern lifted from the forest floor, roots and all. Plants as a spray of fronds you can walk right through.",
  ),
  mushroom: undergrowthItem(
    "mushroom",
    "MUSHROOM",
    "Mushroom",
    "A toadstool picked from damp woodland. Not for eating — plant it back and it grows a red or a brown cap, depending on where it lands.",
  ),
};
