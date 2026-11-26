// 00028-world-pvp.ts
//
// Per-world PvP setting (see packages/lorahworld-common/src/
// WorldDefinition.ts): 'enabled' — players' strikes and damaging
// projectiles wound each other, as they always have; 'disabled' — they
// pass through other players. Existing worlds keep PvP, except the
// tutorial world: its row is only ever inserted with its settings (an
// existing row keeps its own), so the tutorial's is turned off here, where
// a fresh database creates it off already. Admins switch it live with
// /pvp; new worlds take DEFAULT_PVP.
import type { Kysely } from "@schemavaults/dbh";

const TUTORIAL_WORLD_ID = "tutorial";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("pvp", "text", (col) => col.notNull().defaultTo("enabled"))
    .execute();
  await db
    .updateTable("worlds")
    .set({ pvp: "disabled" })
    .where("id", "=", TUTORIAL_WORLD_ID)
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("pvp").execute();
}
