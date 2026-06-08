import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";

export default async function createWorld(
  db: Kysely<LorahworldServerDatabaseTables> | Transaction<LorahworldServerDatabaseTables>,
  newWorld: WorldDefinition
): Promise<void> {
  await db.insertInto('worlds').values({
    id: newWorld.id,
    name: newWorld.name
  }).execute()
}
