import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  isCharacterTutorialStatus,
  type CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";

/**
 * Where a character stands with the tutorial, or null when the character
 * does not exist. A value the schema does not know (a row written by a
 * newer server) reads as 'skipped': never pull an unknown character into
 * the tutorial.
 */
export default async function getCharacterTutorialStatus(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  character_id: string,
): Promise<CharacterTutorialStatus | null> {
  const row = await db
    .selectFrom("characters")
    .select(["tutorial"])
    .where("id", "=", character_id)
    .executeTakeFirst();
  if (!row) {
    return null;
  }
  return isCharacterTutorialStatus(row.tutorial) ? row.tutorial : "skipped";
}
