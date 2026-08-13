// 00009-worlds-created-at.ts
//
// Records when each world was created, for the admin worlds overview. New rows
// default to the insertion time. Existing rows are backfilled from
// `time_epoch_ms`: a world's clock epoch defaults to the row's creation time
// (see 00005), so it is the closest record of creation the schema already has.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("created_at_ms", "bigint")
    .execute();
  await db
    .updateTable("worlds")
    .set({ created_at_ms: sql`time_epoch_ms` })
    .execute();
  await db.schema
    .alterTable("worlds")
    .alterColumn("created_at_ms", (col) => col.setNotNull())
    .alterColumn("created_at_ms", (col) =>
      col.setDefault(sql`(extract(epoch from now()) * 1000)::bigint`),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("created_at_ms").execute();
}
