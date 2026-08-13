import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  WORLD_ROW_COLUMNS,
  parseStoredWorldRow,
  type IStoredWorld,
} from "./world-row-mapping";

export type { IStoredWorld } from "./world-row-mapping";

/** Every stored world, with its row metadata (creation time). */
export default async function listWorlds(
  db: Kysely<LorahworldServerDatabaseTables> | Transaction<LorahworldServerDatabaseTables>
): Promise<readonly IStoredWorld[]> {
  const rows = await db
    .selectFrom('worlds')
    .select(WORLD_ROW_COLUMNS)
    .execute();
  return rows.map((row): IStoredWorld => parseStoredWorldRow(row));
}
