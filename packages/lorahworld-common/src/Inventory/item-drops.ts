// item-drops.ts
//
// A drop table: the item stacks something may leave behind, each with a
// chance and a quantity. Broken blocks (`block-drops.ts`) and slain mobs
// (`MobTypeDefinition.loot`) both roll one.

import type { ItemTypeId } from "./ItemTypeId";

export interface IItemDropEntry {
  readonly item_type_id: ItemTypeId;
  /** Probability in (0, 1] that this entry drops. */
  readonly chance: number;
  /**
   * How many items the drop holds: a fixed count, or an inclusive
   * `[min, max]` range rolled uniformly per drop. Defaults to one.
   */
  readonly quantity?: number | readonly [min: number, max: number];
}

export interface IRolledItemDrop {
  item_type_id: ItemTypeId;
  quantity: number;
}

/** Random source in [0, 1); injectable so tests can pin the roll. */
export type TDropRoll = () => number;

/** The smallest and largest stack an entry can drop. */
export function itemDropQuantityRange(
  entry: IItemDropEntry,
): [min: number, max: number] {
  const quantity = entry.quantity ?? 1;
  return typeof quantity === "number" ? [quantity, quantity] : [quantity[0], quantity[1]];
}

/**
 * Roll a drop table into the item stacks it drops this time. Entries with a
 * chance of 1 always drop; the others drop when the roll lands under their
 * chance. A ranged quantity spends one more roll, spread uniformly over the
 * inclusive range.
 */
export function rollItemDrops(
  table: readonly IItemDropEntry[],
  roll: TDropRoll = Math.random,
): IRolledItemDrop[] {
  const drops: IRolledItemDrop[] = [];
  for (const entry of table) {
    if (entry.chance >= 1 || roll() < entry.chance) {
      const [min, max] = itemDropQuantityRange(entry);
      const quantity: number =
        max > min ? min + Math.floor(roll() * (max - min + 1)) : min;
      drops.push({
        item_type_id: entry.item_type_id,
        quantity: Math.min(max, Math.max(min, quantity)),
      });
    }
  }
  return drops;
}
