import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import {
  WORLD_DUNGEON_ROW_COLUMNS,
  parseWorldDungeonRow,
} from "./world-dungeon-row-mapping";

/** The dungeon a world is, or null for a world that is not a dungeon. */
export default async function getWorldDungeon(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  world_id: string,
): Promise<WorldDungeon | null> {
  const row = await db
    .selectFrom("world_dungeons")
    .select(WORLD_DUNGEON_ROW_COLUMNS)
    .where("world_id", "=", world_id)
    .executeTakeFirst();
  return row ? parseWorldDungeonRow(row) : null;
}
