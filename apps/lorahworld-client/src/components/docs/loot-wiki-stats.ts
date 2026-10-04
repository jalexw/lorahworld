import { getItemTypeDefinition, itemDropQuantityRange, type ItemTypeId } from "@lorahworld/common/Inventory";
import {
  getLootTableDefinition,
  type ICastleStructureDefinition,
  type LootTableId,
} from "@lorahworld/common/Structures";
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
