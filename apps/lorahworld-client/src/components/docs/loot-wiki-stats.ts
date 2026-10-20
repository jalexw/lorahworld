// loot-wiki-stats.ts
//
// What the wiki says about loot tables (`@lorahworld/common/Structures`
// loot): a table's entries and picks spelled out, where each table is
// listed (an abandoned castle's chests on the structures page, a cleared
// dungeon's hoard on the dungeons page), and — on an item's entry — the
// chests it can turn up in, with the chance.

import {
  getItemTypeDefinition,
  itemDropQuantityRange,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import {
  getLootTableDefinition,
  listLootTableDefinitions,
  type ICastleStructureDefinition,
  type LootTableId,
} from "@lorahworld/common/Structures";
import {
  listDungeonTypeDefinitions,
  type IDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber, formatPercent } from "./stat-formatting";

/** One line of a loot table for the wiki: the item, how many, how often. */
export interface ILootWikiEntry {
  item_type_id: ItemTypeId;
  /** "Arrow ×12–32" / "Iron Sword". */
  label: string;
  /** "85%". */
  chance: string;
}

/** A loot table's entries, spelled out (in the table's order). */
export function listLootWikiEntries(loot_table_id: LootTableId): ILootWikiEntry[] {
  return getLootTableDefinition(loot_table_id).entries.map((entry) => {
    const [min, max] = itemDropQuantityRange(entry);
    const name: string = getItemTypeDefinition(entry.item_type_id).display_name;
    const quantity: string =
      max <= 1 ? "" : min === max ? ` ×${formatNumber(min)}` : ` ×${formatNumber(min)}–${formatNumber(max)}`;
    return {
      item_type_id: entry.item_type_id,
      label: `${name}${quantity}`,
      chance: formatPercent(entry.chance),
    };
  });
}

/** One pick of a loot table for the wiki: "A grimoire — 35%", and what it may be. */
export interface ILootPickWikiEntry {
  /** "A grimoire". */
  label: string;
  /** "35%". */
  chance: string;
  item_type_ids: readonly ItemTypeId[];
  /** "One of 10, at random: Grimoire of Hellfire, …". */
  hint: string;
}

/** A loot table's picks — one item of a kind, whichever — spelled out. */
export function listLootPickWikiEntries(loot_table_id: LootTableId): ILootPickWikiEntry[] {
  return (getLootTableDefinition(loot_table_id).picks ?? []).map((pick) => ({
    label: pick.label.charAt(0).toUpperCase() + pick.label.slice(1),
    chance: formatPercent(pick.chance),
    item_type_ids: pick.item_type_ids,
    hint: `One of ${pick.item_type_ids.length}, at random: ${pick.item_type_ids
      .map((item_type_id) => getItemTypeDefinition(item_type_id).display_name)
      .join(", ")}`,
  }));
}

/** Anchor id of a loot table's list, on whichever page shows it. */
export function lootTableWikiAnchorId(loot_table_id: LootTableId): string {
  return `loot-table-${loot_table_id.replaceAll("_", "-")}`;
}

/** The dungeons whose hoard, once cleared, is filled from a table. */
export function listDungeonsHoarding(loot_table_id: LootTableId): IDungeonTypeDefinition[] {
  return listDungeonTypeDefinitions().filter(
    (definition) => definition.hoard_loot === loot_table_id,
  );
}

/** The distinct hoard tables the dungeons fill from, in registry order. */
export function listDungeonHoardLootTables(): LootTableId[] {
  return [...new Set(listDungeonTypeDefinitions().map((definition) => definition.hoard_loot))];
}

/**
 * Where a table is listed: a dungeon hoard on the dungeons page, every
 * other table (an abandoned castle's chests) on the structures page.
 */
export function lootTableWikiHref(loot_table_id: LootTableId): string {
  const page: string =
    listDungeonsHoarding(loot_table_id).length > 0 ? "/docs/dungeons" : "/docs/structures";
  return `${page}#${lootTableWikiAnchorId(loot_table_id)}`;
}

/**
 * The chance a chest filled from a table holds at least one of an item:
 * every entry for it and every pick that may give it (one item of its list
 * at random), rolled independently. 0 when the table never gives it.
 */
export function lootTableItemChance(loot_table_id: LootTableId, item_type_id: ItemTypeId): number {
  const table = getLootTableDefinition(loot_table_id);
  const chances: number[] = [
    ...table.entries
      .filter((entry) => entry.item_type_id === item_type_id)
      .map((entry) => entry.chance),
    ...(table.picks ?? [])
      .filter((pick) => pick.item_type_ids.includes(item_type_id))
      .map((pick) => pick.chance / pick.item_type_ids.length),
  ];
  return 1 - chances.reduce((none, chance) => none * (1 - Math.min(1, chance)), 1);
}

/** The loot tables that can hold an item, with the chance a chest holds one. */
export function listLootTablesHoldingItem(
  item_type_id: ItemTypeId,
): { loot_table_id: LootTableId; display_name: string; chance: number }[] {
  return listLootTableDefinitions()
    .map((table) => ({
      loot_table_id: table.loot_table_id,
      display_name: table.display_name,
      chance: lootTableItemChance(table.loot_table_id, item_type_id),
    }))
    .filter((source) => source.chance > 0);
}

/** "Found in": the chests an item turns up in, e.g. "Dungeon Hoard (11.8%)". */
export function describeItemLootSources(item_type_id: ItemTypeId): WikiStat | null {
  const sources = listLootTablesHoldingItem(item_type_id);
  if (sources.length === 0) {
    return null;
  }
  return {
    label: "Found in",
    value: sources
      .map((source) => `${source.display_name} (${formatPercent(source.chance)})`)
      .join(", "),
    hint: "The chance a loot chest holds one: an abandoned castle's, or the hoard a cleared dungeon leaves by its way out",
  };
}

/** "1 Castle Treasure Chest, 2–3 Castle Storeroom Chests": a castle's loot chests in words. */
export function describeCastleLootChests(definition: ICastleStructureDefinition): string {
  const { castle } = definition;
  const [min, max] = castle.storeroom_chests;
  const storeroom: string = getLootTableDefinition(castle.storeroom_loot).display_name;
  return [
    `1 ${getLootTableDefinition(castle.treasure_loot).display_name}`,
    `${min === max ? formatNumber(min) : `${formatNumber(min)}–${formatNumber(max)}`} ${storeroom}s`,
  ].join(", ");
}

/** The loot tables a castle's chests are filled from, the treasure first. */
export function listCastleLootTables(definition: ICastleStructureDefinition): LootTableId[] {
  return [definition.castle.treasure_loot, definition.castle.storeroom_loot];
}
