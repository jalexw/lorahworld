// 00027-tutorial-world-fair-skies.ts
//
// Move the tutorial world onto the 'fair' atmosphere (see
// packages/lorahworld-common/src/Atmosphere/atmosphere-types/fair.ts): the
// overworld's sky, but only ever clear or partly cloudy, with no morning
// mist — fog and rain made the vale hard for new players to find their way
// through. The tutorial's row is only ever inserted with its settings (an
// existing row keeps its own), so rows created before the change are moved
// here; a fresh database creates the row with 'fair' already.
import type { Kysely } from "@schemavaults/dbh";

const TUTORIAL_WORLD_ID = "tutorial";

export async function up(db: Kysely<any>): Promise<void> {
  await db
    .updateTable("worlds")
    .set({ atmosphere: "fair" })
    .where("id", "=", TUTORIAL_WORLD_ID)
    .where("atmosphere", "=", "overworld")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  // An older build does not know the 'fair' atmosphere: back to the overworld
  await db
    .updateTable("worlds")
    .set({ atmosphere: "overworld" })
    .where("atmosphere", "=", "fair")
    .execute();
}
