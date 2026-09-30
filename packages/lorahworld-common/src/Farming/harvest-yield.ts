// harvest-yield.ts
//
// Rolling a harvest: the farm block's harvest drops, each scaled by the
// harvester's botany modifier for what it is (grain, honey or seeds), and
// the grain or honey doubled when a double harvest comes up. Pure, with an
// injectable roll, like the block and mob drop tables.

import type { IRolledItemDrop, TDropRoll } from "@/Inventory/item-drops";
import { itemDropQuantityRange } from "@/Inventory/item-drops";
import type { HarvestYieldKind, IFarmBlockDefinition } from "./FarmBlockDefinition";
import { NEUTRAL_HARVEST_MODIFIERS, type IHarvestModifiers } from "./harvest-modifiers";

/**
 * A quantity scaled by a multiplier, rounded stochastically so a +20%
 * bonus on one item is a one-in-five chance of a second rather than
 * nothing at all: the whole part always, plus one more with the chance of
 * the fraction.
 */
export function scaleHarvestQuantity(
  quantity: number,
  multiplier: number,
  roll: TDropRoll = Math.random,
): number {
  const exact: number = quantity * Math.max(0, multiplier);
  const whole: number = Math.floor(exact + 1e-9);
  const fraction: number = exact - whole;
  return fraction > 1e-9 && roll() < fraction ? whole + 1 : whole;
}

/**
 * The kinds of harvested stack a double harvest never doubles: the seeds a
 * harvest saves come once (a double harvest is of the crop).
 */
export const UNDOUBLED_HARVEST_YIELDS: readonly HarvestYieldKind[] = ["seeds"];

export interface IRolledHarvest {
  drops: IRolledItemDrop[];
  /** Whether the grain or honey came twice over. */
  doubled: boolean;
}

/**
 * Roll one harvest of a farm block for a harvester with the given
 * modifiers. Entries that miss their chance, or scale to nothing, drop
 * nothing; seeds are never doubled (a double harvest is of the crop).
 */
export function rollFarmHarvest(
  definition: IFarmBlockDefinition,
  modifiers: IHarvestModifiers = NEUTRAL_HARVEST_MODIFIERS,
  roll: TDropRoll = Math.random,
): IRolledHarvest {
  const doubled: boolean =
    modifiers.double_harvest_chance > 0 && roll() < modifiers.double_harvest_chance;
  const drops: IRolledItemDrop[] = [];
  for (const entry of definition.harvest.drops) {
    if (entry.chance < 1 && roll() >= entry.chance) {
      continue;
    }
    const [min, max] = itemDropQuantityRange(entry);
    const rolled: number = max > min ? Math.min(max, min + Math.floor(roll() * (max - min + 1))) : min;
    let quantity: number = scaleHarvestQuantity(
      rolled,
      modifiers.yield_multipliers[entry.yield],
      roll,
    );
    if (doubled && !UNDOUBLED_HARVEST_YIELDS.includes(entry.yield)) {
      quantity *= 2;
    }
    if (quantity > 0) {
      drops.push({ item_type_id: entry.item_type_id, quantity });
    }
  }
  return { drops, doubled };
}
