// potion-item-types.ts
//
// The potions as items: one flask per entry of the potion registry
// (`@/Potions` — its `item_type_id`), named and described by its potion,
// drunk on right click (`use_action: { kind: "drink" }`). Their icons are
// one flask recipe filled with each potion's colours, in the client's
// `game/world/textures/potion-sprites.ts` (rendered by
// `scripts/render-item-icons.ts`).

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { POTION_MAX_STACK_SIZE } from "./stack-sizes";
import { getPotionDefinition } from "@/Potions/potion-registry";
import type { PotionId } from "@/Potions/PotionId";

export const POTION_ITEM_TYPE_IDS = [
  "healing_potion",
  "greater_healing_potion",
  "mana_potion",
  "swiftness_potion",
  "featherfall_potion",
  "water_walking_potion",
  "water_breathing_potion",
  "stoneskin_potion",
  "might_potion",
  "clarity_potion",
  "shadows_potion",
  "glowing_potion",
  "warding_potion",
] as const satisfies readonly ItemTypeId[];

export type PotionItemTypeId = (typeof POTION_ITEM_TYPE_IDS)[number];

/** A potion's flask as an item type. */
export function createPotionItemType(potion_id: PotionId): ItemTypeDefinition {
  const potion = getPotionDefinition(potion_id);
  return {
    item_type_id: potion.item_type_id,
    display_name: potion.display_name,
    description: potion.description,
    icon_path: `/items/${potion.item_type_id}.png`,
    max_stack_size: POTION_MAX_STACK_SIZE,
    use_action: { kind: "drink", potion_id },
  };
}

export const POTION_ITEM_TYPES: Record<PotionItemTypeId, ItemTypeDefinition> = {
  healing_potion: createPotionItemType("healing"),
  greater_healing_potion: createPotionItemType("greater_healing"),
  mana_potion: createPotionItemType("mana"),
  swiftness_potion: createPotionItemType("swiftness"),
  featherfall_potion: createPotionItemType("featherfall"),
  water_walking_potion: createPotionItemType("water_walking"),
  water_breathing_potion: createPotionItemType("water_breathing"),
  stoneskin_potion: createPotionItemType("stoneskin"),
  might_potion: createPotionItemType("might"),
  clarity_potion: createPotionItemType("clarity"),
  shadows_potion: createPotionItemType("shadows"),
  glowing_potion: createPotionItemType("glowing"),
  warding_potion: createPotionItemType("warding"),
};

/** Whether an item is a potion (its use action is `drink`). */
export function isPotionItemType(item_type_id: ItemTypeId): item_type_id is PotionItemTypeId {
  return (POTION_ITEM_TYPE_IDS as readonly ItemTypeId[]).includes(item_type_id);
}
