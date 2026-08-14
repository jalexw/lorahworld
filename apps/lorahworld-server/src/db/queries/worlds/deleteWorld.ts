// deleteWorld.ts
//
// Permanently deletes a world row. The world's terrain (world_terrain) and
// blocks (world_blocks) reference worlds.id with ON DELETE CASCADE, so this
// single delete removes everything the world ever persisted.

import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

/**
 * Delete the world (and, via cascade, its terrain and blocks) and return the
 * definition it had, or null when no world with that id exists.
 */
export default async function deleteWorld(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  world_id: string,
): Promise<WorldDefinition | null> {
  const row = await db
    .deleteFrom("worlds")
    .where("id", "=", world_id)
    .returning(WORLD_ROW_COLUMNS)
    .executeTakeFirst();
  if (!row) {
    return null;
  }
  return parseWorldRow(row);
}
