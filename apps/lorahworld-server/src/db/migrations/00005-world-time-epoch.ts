// 00005-world-time-epoch.ts
//
// Gives every world its own clock: `time_epoch_ms` is the Unix timestamp (ms)
// the world's time started at. World time is real time elapsed since this
// epoch, so it keeps advancing while the world is unloaded and survives world
// worker restarts. Existing worlds start their clock when this migration runs.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("time_epoch_ms", "bigint", (col) =>
      col.notNull().defaultTo(sql`(extract(epoch from now()) * 1000)::bigint`),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("time_epoch_ms").execute();
}
