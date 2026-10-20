// roll-loot.ts
//
// Filling a chest from a loot table with a seeded random stream: the same
// seed always fills the same chest with the same stacks (ids included), in
// the same slots, so a generated chunk's chests come out identical however
// often it is generated.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import { rollItemDrops, type IRolledItemDrop } from "@/Inventory/item-drops";
import { getItemMaxStackSize } from "@/Inventory/inventory-slots";
import { createSeededInventoryItem } from "@/Inventory/seeded-inventory-item";
import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { ILootPick, LootTableId } from "./LootTable";
import { getLootTableDefinition } from "./registry";

/** The items a table's picks give: one of each pick's list, on its chance. */
export function rollLootPicks(
  picks: readonly ILootPick[],
  random: TSeededRandom,
): IRolledItemDrop[] {
  const rolled: IRolledItemDrop[] = [];
  for (const pick of picks) {
    if (pick.item_type_ids.length === 0 || (pick.chance < 1 && random() >= pick.chance)) {
      continue;
    }
    const index: number = Math.min(
      pick.item_type_ids.length - 1,
      Math.floor(random() * pick.item_type_ids.length),
    );
    rolled.push({ item_type_id: pick.item_type_ids[index]!, quantity: 1 });
  }
  return rolled;
}

/** The stacks a roll of a table gives: never nothing, never past a stack's size. */
export function rollLootStacks(loot_table_id: LootTableId, random: TSeededRandom): IRolledItemDrop[] {
  const { entries, picks } = getLootTableDefinition(loot_table_id);
  const rolled: IRolledItemDrop[] = rollItemDrops(entries, random);
  if (rolled.length === 0 && entries.length > 0) {
    // An empty treasure chest is no treasure: the first entry always shows up
    rolled.push(...rollItemDrops([{ ...entries[0]!, chance: 1 }], random));
  }
  rolled.push(...rollLootPicks(picks ?? [], random));
  return rolled.flatMap(({ item_type_id, quantity }): IRolledItemDrop[] => {
    const max: number = getItemMaxStackSize(item_type_id);
    const stacks: IRolledItemDrop[] = [];
    for (let left = quantity; left > 0; left -= max) {
      stacks.push({ item_type_id, quantity: Math.min(max, left) });
    }
    return stacks;
  });
}

/**
 * A chest's `capacity` slots filled from a loot table: each stack in a slot
 * of its own, scattered through the chest rather than packed at the front.
 * Stacks beyond the chest's room are left out.
 */
export function rollLootContents(
  loot_table_id: LootTableId,
  capacity: number,
  random: TSeededRandom,
): (IInventoryItem | null)[] {
  const slots: (IInventoryItem | null)[] = new Array<IInventoryItem | null>(capacity).fill(null);
  const free: number[] = Array.from({ length: capacity }, (_, index) => index);
  for (const stack of rollLootStacks(loot_table_id, random)) {
    if (free.length === 0) {
      break;
    }
    const [slot] = free.splice(Math.floor(random() * free.length), 1);
    slots[slot!] = createSeededInventoryItem(stack.item_type_id, stack.quantity, random);
  }
  return slots;
}
