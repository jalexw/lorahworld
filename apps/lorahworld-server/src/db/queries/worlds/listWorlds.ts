import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import { createWorldDefinitionSchema, type WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { z } from "zod";

const worldRowsSchema = createWorldDefinitionSchema(z).array();

export default async function listWorlds(
  db: Kysely<LorahworldServerDatabaseTables> | Transaction<LorahworldServerDatabaseTables>
): Promise<readonly WorldDefinition[]> {
  const rows = await db
    .selectFrom('worlds')
    .select(['id', 'name', 'terrain_generator', 'time_epoch_ms'])
    .execute();
  const parsed = await worldRowsSchema.safeParseAsync(rows.map((row): WorldDefinition => ({
    ...row,
    // bigint may surface as a string depending on the driver
    time_epoch_ms: Number(row.time_epoch_ms),
    type: "world-definition"
  })));
  if (!parsed.success) {
    throw new TypeError("Failed to parse world definitions from database!", { cause: parsed.error });
  }
  return parsed.data;
}
