import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";

/** uids of every admin, oldest grant first. */
export default async function listAdmins(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
): Promise<readonly string[]> {
  const rows = await db
    .selectFrom("admins")
    .select("uid")
    .orderBy("created_at", "asc")
    .execute();
  return rows.map((row): string => row.uid);
}
