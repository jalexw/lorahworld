import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import {
  WORLD_DUNGEON_ROW_COLUMNS,
  parseWorldDungeonRow,
} from "./world-dungeon-row-mapping";

/** Every dungeon world's record, keyed by its world id. */
export default async function listWorldDungeons(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
): Promise<ReadonlyMap<string, WorldDungeon>> {
  const rows = await db
    .selectFrom("world_dungeons")
    .select(WORLD_DUNGEON_ROW_COLUMNS)
    .execute();
  return new Map(rows.map((row) => [row.world_id, parseWorldDungeonRow(row)]));
}
