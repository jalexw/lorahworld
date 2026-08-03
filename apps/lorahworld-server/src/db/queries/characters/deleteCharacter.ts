import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { Character } from "@lorahworld/common/player";
import characterFromRow from "./character-row-mapping";

export interface IDeleteCharacterOpts {
  character_id: string;
  /** The character is only deleted when it belongs to this user. */
  owner_uid: string;
}

/**
 * Permanently delete a character. Returns the deleted character's last stored
 * state, or null when no character matched the (id, owner) pair.
 */
export default async function deleteCharacter(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: IDeleteCharacterOpts,
): Promise<Character | null> {
  const row = await db
    .deleteFrom("characters")
    .where("id", "=", opts.character_id)
    .where("owner_uid", "=", opts.owner_uid)
    .returning(["id", "owner_uid", "name", "appearance"])
    .executeTakeFirst();
  if (!row) {
    return null;
  }
  return characterFromRow(row);
}
