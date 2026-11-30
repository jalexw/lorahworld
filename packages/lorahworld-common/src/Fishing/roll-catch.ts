// roll-catch.ts
//
// What a reel brings up: every catch's weight in the water the float lies
// in (its first habitat that holds there, scaled by the angler's luck),
// one rolled among them, its quantity rolled, and a fish now and then
// doubled (a second-fish skill). Pure; the roll is injectable.

import type { IFishingCatchDefinition } from "./FishingCatchDefinition";
import type { FishingCatchId } from "./FishingCatchId";
import { listFishingCatches } from "./catch-registry";
import { fishingWaterDepthBand, type IFishingWater } from "./fishing-water";
import { NEUTRAL_FISHING_MODIFIERS, type IFishingModifiers } from "./fishing-modifiers";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";

/** A catch's weight among what bites in a water, before luck: 0 where it does not bite. */
export function fishingCatchBaseWeight(
  definition: IFishingCatchDefinition,
  water: IFishingWater,
): number {
  const depth = fishingWaterDepthBand(water.depth);
  for (const habitat of definition.habitats) {
    if (
      (habitat.depth === undefined || habitat.depth === depth) &&
      (habitat.climate === undefined || habitat.climate === water.climate) &&
      (habitat.time === undefined || habitat.time === water.time)
    ) {
      return habitat.weight;
    }
  }
  return 0;
}

/** A catch's weight in a water for an angler of the given luck. */
export function fishingCatchWeight(
  definition: IFishingCatchDefinition,
  water: IFishingWater,
  modifiers: IFishingModifiers = NEUTRAL_FISHING_MODIFIERS,
): number {
  const weight: number = fishingCatchBaseWeight(definition, water);
  if (definition.lucky) {
    return weight * (1 + modifiers.luck);
  }
  if (definition.kind === "junk") {
    return weight * Math.max(0, 1 - modifiers.luck / 2);
  }
  return weight;
}

export interface IFishingCatchShare {
  catch_id: FishingCatchId;
  /** Its share (0 to 1) of the catches in the water. */
  share: number;
}

/** Each catch's share of what bites in a water — what the wiki quotes. */
export function getFishingCatchShares(
  water: IFishingWater,
  modifiers: IFishingModifiers = NEUTRAL_FISHING_MODIFIERS,
): IFishingCatchShare[] {
  const weights = listFishingCatches().map((definition) => ({
    catch_id: definition.catch_id,
    weight: fishingCatchWeight(definition, water, modifiers),
  }));
  const total: number = weights.reduce((sum, entry) => sum + entry.weight, 0);
  return weights
    .filter((entry) => entry.weight > 0)
    .map((entry) => ({ catch_id: entry.catch_id, share: entry.weight / total }));
}

export interface IRolledFishingCatch {
  catch_id: FishingCatchId;
  item_type_id: ItemTypeId;
  quantity: number;
  experience: number;
}

/** Roll what a reel brings up out of a water. */
export function rollFishingCatch(
  water: IFishingWater,
  modifiers: IFishingModifiers = NEUTRAL_FISHING_MODIFIERS,
  random: () => number = Math.random,
): IRolledFishingCatch {
  const candidates = listFishingCatches()
    .map((definition) => ({ definition, weight: fishingCatchWeight(definition, water, modifiers) }))
    .filter((entry) => entry.weight > 0);
  const total: number = candidates.reduce((sum, entry) => sum + entry.weight, 0);
  let roll: number = random() * total;
  let picked: IFishingCatchDefinition = candidates[candidates.length - 1]!.definition;
  for (const entry of candidates) {
    roll -= entry.weight;
    if (roll < 0) {
      picked = entry.definition;
      break;
    }
  }
  let quantity: number = rollQuantity(picked.quantity, random);
  if (picked.kind === "fish" && modifiers.double_catch_chance > 0 && random() < modifiers.double_catch_chance) {
    quantity *= 2;
  }
  return {
    catch_id: picked.catch_id,
    item_type_id: picked.item_type_id,
    quantity,
    experience: picked.experience,
  };
}

function rollQuantity(quantity: number | readonly [number, number], random: () => number): number {
  if (typeof quantity === "number") {
    return quantity;
  }
  const [min, max] = quantity;
  return min + Math.floor(random() * (max - min + 1));
}
