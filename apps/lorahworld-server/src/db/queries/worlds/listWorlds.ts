import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { WORLD_ROW_COLUMNS, parseWorldRow } from "./world-row-mapping";

/** Every stored world's definition. */
export default async function listWorlds(
  db: Kysely<LorahworldServerDatabaseTables> | Transaction<LorahworldServerDatabaseTables>
): Promise<readonly WorldDefinition[]> {
  const rows = await db
    .selectFrom('worlds')
    .select(WORLD_ROW_COLUMNS)
    .execute();
  return rows.map((row): WorldDefinition => parseWorldRow(row));
}
