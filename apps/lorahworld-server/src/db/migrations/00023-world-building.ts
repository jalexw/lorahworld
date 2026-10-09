// 00023-world-building.ts
//
// Per-world building setting (see packages/lorahworld-common/src/
// WorldDefinition.ts): 'enabled' — players place and break blocks, till and
// sow; 'disabled' — nobody does. Existing worlds keep building, except the
// dungeon worlds (those with a world_dungeons row): their walls used to be
// unbreakable blocks, and are now ordinary blocks kept standing by this
// setting. Admins switch it live with /building; new worlds take
// DEFAULT_BUILDING, new dungeon worlds are always created disabled.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("building", "text", (col) => col.notNull().defaultTo("enabled"))
    .execute();
  await db
    .updateTable("worlds")
    .set({ building: "disabled" })
    .where("id", "in", db.selectFrom("world_dungeons").select("world_id"))
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("building").execute();
}
