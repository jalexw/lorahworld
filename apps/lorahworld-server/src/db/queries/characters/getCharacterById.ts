import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { Character } from "@lorahworld/common/player";
import characterFromRow from "./character-row-mapping";

/** Load a single character by its id, or null when it does not exist. */
export default async function getCharacterById(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  character_id: string,
): Promise<Character | null> {
  const row = await db
    .selectFrom("characters")
    .select(["id", "owner_uid", "name", "appearance"])
    .where("id", "=", character_id)
    .executeTakeFirst();
  if (!row) {
    return null;
  }
  return characterFromRow(row);
}
