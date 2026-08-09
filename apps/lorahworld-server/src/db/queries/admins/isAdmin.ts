import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";

/** True when the given uid is listed in the admins table. */
export default async function isAdmin(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  uid: string,
): Promise<boolean> {
  if (!uid) {
    return false;
  }
  const row = await db
    .selectFrom("admins")
    .select("uid")
    .where("uid", "=", uid)
    .executeTakeFirst();
  return !!row;
}
