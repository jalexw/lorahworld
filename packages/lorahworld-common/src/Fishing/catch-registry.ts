// catch-registry.ts
//
// The catch registry, assembled from `catches/`: everything a line can
// bring up, keyed by its id.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { IFishingCatchDefinition } from "./FishingCatchDefinition";
import { fishingCatchIds, type FishingCatchId } from "./FishingCatchId";
import { FISH_CATCHES } from "./catches/fish-catches";
import { ODDMENT_CATCHES } from "./catches/oddment-catches";

export const FISHING_CATCHES: Record<FishingCatchId, IFishingCatchDefinition> = {
  ...FISH_CATCHES,
  ...ODDMENT_CATCHES,
};

export function getFishingCatchDefinition(catch_id: FishingCatchId): IFishingCatchDefinition {
  const definition = FISHING_CATCHES[catch_id];
  if (!definition) {
    throw new Error(`Unknown fishing catch: '${String(catch_id)}'`);
  }
  return definition;
}

/** Every catch, in the registry's order. */
export function listFishingCatches(): readonly IFishingCatchDefinition[] {
  return fishingCatchIds.map((catch_id) => getFishingCatchDefinition(catch_id));
}

/** The catches that bring up an item (the wiki's "Caught by fishing"). */
export function listFishingCatchesOf(item_type_id: ItemTypeId): readonly IFishingCatchDefinition[] {
  return listFishingCatches().filter((definition) => definition.item_type_id === item_type_id);
}
