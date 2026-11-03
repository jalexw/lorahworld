// held-item-light-anchors.ts
//
// Where in a held item its light hangs (see `HeldItemLight`), in the
// item's own space (grip at the origin, length up +Y): in the torch's
// flame, in the hand lantern's glass. The light itself — colour, reach,
// flicker — is the item type's `held_light` in the common registry; this
// is the model's half.

import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { TORCH_FLAME_CENTER_Y } from "../torch-dimensions";
import { heldBlockLift, heldBlockScale } from "../held-block-dimensions";
import { LANTERN_GLASS_CENTER_Y } from "@/game/world/blocks/cottage-block-appearance";

/** The held lantern's glass: its block miniature's glass, at the size it is carried. */
export const HELD_LANTERN_GLASS_Y: number =
  heldBlockLift("lantern") + LANTERN_GLASS_CENTER_Y * heldBlockScale("lantern");

/** Where the light hangs on a light item with no anchor of its own. */
export const DEFAULT_HELD_ITEM_LIGHT_ANCHOR_Y = 0.5 as const satisfies number;

const HELD_ITEM_LIGHT_ANCHORS: Partial<Record<ItemTypeId, number>> = {
  torch: TORCH_FLAME_CENTER_Y,
  lantern: HELD_LANTERN_GLASS_Y,
};

/** How far up the item (from the grip) its light hangs. */
export function getHeldItemLightAnchorY(item_type_id: ItemTypeId): number {
  return HELD_ITEM_LIGHT_ANCHORS[item_type_id] ?? DEFAULT_HELD_ITEM_LIGHT_ANCHOR_Y;
}
