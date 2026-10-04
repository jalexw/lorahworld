// LootTable.ts
//
// What the world's loot chests are filled with, as data: each loot table is
// a drop table (the same `IItemDropEntry` shape blocks and mobs roll — an
// item, its chance, a fixed or ranged quantity) that the world generator
// rolls once, with the site's seed, when it builds a chest (see
// `roll-loot.ts`). Adding a table is one entry here and in the registry;
// a structure names the tables its chests are filled from.

import type { IItemDropEntry } from "@/Inventory/item-drops";

export const lootTableIds = [
  "castle_treasure",
  "castle_storeroom",
] as const satisfies readonly string[];

export type LootTableId = (typeof lootTableIds)[number];

export function isLootTableId(value: unknown): value is LootTableId {
  return (
    typeof value === "string" && (lootTableIds as readonly string[]).includes(value)
  );
}

export interface ILootTableDefinition {
  readonly loot_table_id: LootTableId;
  /** What the wiki calls a chest filled from it. */
  readonly display_name: string;
  readonly description: string;
  /** Rolled entry by entry; a roll that comes up empty takes the first entry. */
  readonly entries: readonly IItemDropEntry[];
}
