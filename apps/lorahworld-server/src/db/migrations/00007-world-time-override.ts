// 00007-world-time-override.ts
//
// Records the last time a world's clock was manually set by an admin (the
// `setTime` command). `time_epoch_ms` alone cannot express this: it is the
// world's original start of time, and rewriting it would lose that. Instead
// the override says "this world read phase P at time T", and the world's
// effective clock epoch is derived from it (see WorldTime.ts's
// resolveWorldTimeEpochMs), so time keeps advancing normally from whatever it
// was set to.
//
// Setting the time of *all* worlds writes the same override to every row, so a
// world's own row always answers "when was this world's time last overridden?".
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    // Daylight cycle phase in [0, 1): 0 = sunrise, 0.25 = noon, 0.5 = sunset.
    .addColumn("time_override_phase", "double precision")
    // Unix timestamp (ms) the override was applied at.
    .addColumn("time_override_at_ms", "bigint")
    // uid of the admin that applied it.
    .addColumn("time_override_by_uid", "uuid")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .dropColumn("time_override_phase")
    .dropColumn("time_override_at_ms")
    .dropColumn("time_override_by_uid")
    .execute();
}
