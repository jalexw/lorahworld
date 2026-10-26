// The potion registry, assembled from `potions/`.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { IPotionDefinition } from "./PotionDefinition";
import { potionIds, type PotionId } from "./PotionId";
import { RESTORATIVE_POTIONS } from "./potions/restorative-potions";
import { TRAVEL_POTIONS } from "./potions/travel-potions";
import { BATTLE_POTIONS } from "./potions/battle-potions";
import { MYSTIC_POTIONS } from "./potions/mystic-potions";

export const POTIONS: Record<PotionId, IPotionDefinition> = {
  ...RESTORATIVE_POTIONS,
  ...TRAVEL_POTIONS,
  ...BATTLE_POTIONS,
  ...MYSTIC_POTIONS,
};

export function getPotionDefinition(potion_id: PotionId): IPotionDefinition {
  const definition: IPotionDefinition | undefined = POTIONS[potion_id];
  if (!definition) {
    throw new Error(`Unknown potion: '${String(potion_id)}'`);
  }
  return definition;
}

/** Every potion, in registry (brewing book) order. */
export function listPotionDefinitions(): readonly IPotionDefinition[] {
  return potionIds.map((potion_id) => getPotionDefinition(potion_id));
}

/** The potion an item is a flask of, or null for any other item. */
export function findPotionForItemType(item_type_id: ItemTypeId): IPotionDefinition | null {
  return listPotionDefinitions().find((potion) => potion.item_type_id === item_type_id) ?? null;
}

/** The potions that lay a status effect, for the wiki's "Laid by" rows. */
export function listPotionsLayingEffect(
  effect_id: IPotionDefinition["effects"][number]["effect_id"],
): readonly IPotionDefinition[] {
  return listPotionDefinitions().filter((potion) =>
    potion.effects.some((grant) => grant.effect_id === effect_id),
  );
}
