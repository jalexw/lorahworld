import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { PersistedCharacterState } from "@lorahworld/common/player";
import characterStateFromRow from "./character-state-row-mapping";

/**
 * Load what a character carries between visits, or null when the character
 * has never left a world (nothing persisted yet).
 */
export default async function getCharacterState(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  character_id: string,
): Promise<PersistedCharacterState | null> {
  const row = await db
    .selectFrom("character_states")
    .select([
      "character_id",
      "inventory",
      "stats",
      "equipment",
      "skills",
      "health",
      "mana",
      "world_id",
      "position",
      "tutorial",
      "dungeons_cleared",
      "spawn_points",
      "quests",
    ])
    .where("character_id", "=", character_id)
    .executeTakeFirst();
  if (!row) {
    return null;
  }
  return characterStateFromRow(row);
}
