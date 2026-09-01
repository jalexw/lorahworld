import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type {
  WorldDefinition,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

/** One stored world's definition, or null when no world with that id exists. */
export default async function getWorld(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  world_id: WorldId,
): Promise<WorldDefinition | null> {
  const row = await db
    .selectFrom("worlds")
    .select(WORLD_ROW_COLUMNS)
    .where("id", "=", world_id)
    .executeTakeFirst();
  return row ? parseWorldRow(row) : null;
}
