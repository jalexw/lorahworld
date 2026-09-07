// 00013-world-atmosphere.ts
//
// Per-world atmosphere type (see packages/lorahworld-common/src/Atmosphere):
// 'overworld' worlds have an open sky that follows the day/night cycle with
// clear, cloudy and rainy weather rolling through; 'cavern' worlds are a
// dark cave everywhere — no daylight whatever the clock reads, dense dark
// fog and no weather — for dungeon-style maps. Existing worlds are
// overworlds, hence the default. The live weather itself is not stored: a
// world starts in its atmosphere's initial condition whenever it boots.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("atmosphere", "text", (col) =>
      col.notNull().defaultTo("overworld"),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("atmosphere").execute();
}
