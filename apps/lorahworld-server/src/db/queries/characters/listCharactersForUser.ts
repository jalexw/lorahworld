import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { Character } from "@lorahworld/common/player";
import characterFromRow from "./character-row-mapping";

/** Load every character owned by the given user. */
export default async function listCharactersForUser(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  owner_uid: string,
): Promise<readonly Character[]> {
  const rows = await db
    .selectFrom("characters")
    .select(["id", "owner_uid", "name", "appearance"])
    .where("owner_uid", "=", owner_uid)
    .orderBy("created_at", "asc")
    .execute();
  return rows.map(characterFromRow);
}
