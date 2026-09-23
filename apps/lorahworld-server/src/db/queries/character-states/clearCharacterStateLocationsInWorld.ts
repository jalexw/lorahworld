import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";

/**
 * Forget where characters last stood in a world (for its deletion): their
 * next join into a world of that id — a regenerated default world, say —
 * spawns them fresh instead of on a spot that no longer exists. Inventory,
 * stats and vitals are kept. Returns how many characters were affected.
 */
export default async function clearCharacterStateLocationsInWorld(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  world_id: string,
): Promise<number> {
  const result = await db
    .updateTable("character_states")
    .set({ world_id: null, position: null })
    .where("world_id", "=", world_id)
    .executeTakeFirst();
  return Number(result.numUpdatedRows);
}
