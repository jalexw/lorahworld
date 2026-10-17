// 00024-world-terrain-generator-backfill.ts
//
// Pin every world row with no terrain generator stored to 'biome_v1'. Such
// rows (from before the column was always filled) have been generated with
// the configured default generator, which was 'biome_v1' until the smooth
// 'biome_v2' became the default for new worlds — so without this, they
// would start generating their unexplored chunks with a different
// generator than the one they were built with, leaving seams at the
// frontier. Worlds that stored a generator keep it, as always.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db
    .updateTable("worlds")
    .set({ terrain_generator: "biome_v1" })
    .where("terrain_generator", "is", null)
    .execute();
}

export async function down(_db: Kysely<any>): Promise<void> {
  // Which rows were backfilled is not recorded; leaving them pinned is safe.
}
