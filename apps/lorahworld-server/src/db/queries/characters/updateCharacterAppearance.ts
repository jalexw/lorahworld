import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { Character, PlayerAppearanceDefinition } from "@lorahworld/common/player";
import getCharacterById from "./getCharacterById";

export interface IUpdateCharacterAppearanceOpts {
  character_id: string;
  /** The appearance is only updated when the character belongs to this user. */
  owner_uid: string;
  appearance: PlayerAppearanceDefinition;
}

/**
 * Replace a character's appearance configuration. Returns the updated
 * character, or null when no character matched the (id, owner) pair.
 */
export default async function updateCharacterAppearance(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: IUpdateCharacterAppearanceOpts,
): Promise<Character | null> {
  const result = await db
    .updateTable("characters")
    .set({ appearance: JSON.stringify(opts.appearance) })
    .where("id", "=", opts.character_id)
    .where("owner_uid", "=", opts.owner_uid)
    .executeTakeFirst();
  if (result.numUpdatedRows === 0n) {
    return null;
  }
  return getCharacterById(db, opts.character_id);
}
