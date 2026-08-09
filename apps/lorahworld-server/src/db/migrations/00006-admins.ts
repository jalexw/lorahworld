// 00006-admins.ts
//
// Tracks which users may run privileged commands (e.g. setting a world's time).
// One row per admin uid; a user is an admin exactly when their uid is listed
// here. Rows are seeded from the server's ADMIN_UIDS environment variable on
// boot (so a fresh deployment can bootstrap its first admin) and may otherwise
// be inserted by hand.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("admins")
    .addColumn("uid", "uuid", (col) => col.primaryKey())
    .addColumn("note", "text")
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable("admins").execute();
}
