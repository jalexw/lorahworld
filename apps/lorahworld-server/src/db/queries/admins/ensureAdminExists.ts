import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { NewAdminsTableRow } from "@/db/tables/admins";

export interface IEnsureAdminExistsOpts {
  uid: string;
  /** Free-form note stored with a newly inserted admin row. */
  note?: string | null;
}

/**
 * Grant admin rights to a uid if it does not have them already. Used to seed
 * the admins configured in the environment on boot; an existing row is left
 * untouched (so a hand-written note survives a restart).
 */
export default async function ensureAdminExists(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: IEnsureAdminExistsOpts,
): Promise<void> {
  const newAdminRow: NewAdminsTableRow = {
    uid: opts.uid,
    note: opts.note ?? null,
  };
  await db
    .insertInto("admins")
    .values(newAdminRow)
    .onConflict((oc) => oc.column("uid").doNothing())
    .execute();
}
