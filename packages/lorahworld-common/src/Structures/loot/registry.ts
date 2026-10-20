import type { ILootTableDefinition, LootTableId } from "./LootTable";
import { lootTableIds } from "./LootTable";
import { CASTLE_TREASURE_LOOT } from "./castle-treasure";
import { CASTLE_STOREROOM_LOOT } from "./castle-storeroom";
import { DEMON_KING_HOARD_LOOT, DUNGEON_HOARD_LOOT } from "./dungeon-hoard";

/** Every loot table the world's chests are filled from, keyed by its id. */
export const LOOT_TABLES: Record<LootTableId, ILootTableDefinition> = {
  castle_treasure: CASTLE_TREASURE_LOOT,
  castle_storeroom: CASTLE_STOREROOM_LOOT,
  dungeon_hoard: DUNGEON_HOARD_LOOT,
  demon_king_hoard: DEMON_KING_HOARD_LOOT,
};

export function getLootTableDefinition(loot_table_id: LootTableId): ILootTableDefinition {
  const definition: ILootTableDefinition | undefined = LOOT_TABLES[loot_table_id];
  if (!definition) {
    throw new Error(`Unknown loot table: '${String(loot_table_id)}'`);
  }
  return definition;
}

export function listLootTableDefinitions(): readonly ILootTableDefinition[] {
  return lootTableIds.map((loot_table_id) => getLootTableDefinition(loot_table_id));
}
