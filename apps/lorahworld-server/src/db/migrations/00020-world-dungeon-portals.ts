// 00020-world-dungeon-portals.ts
//
// Per-world dungeon portal setting (see packages/lorahworld-common/src/
// WorldDefinition.ts): 'enabled' — rifts to dungeons tear open near the
// players now and then; 'disabled' — they never do. Existing worlds are
// opted in, except the test world fixtures (their scenes are laid out to
// exact coordinates, which a rift would disturb); the column defaults to
// 'disabled' so a row inserted without it never surprises anyone. Admins
// switch it live with /dungeonportals; new worlds take
// DEFAULT_DUNGEON_PORTALS.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("dungeon_portals", "text", (col) =>
      col.notNull().defaultTo("disabled"),
    )
    .execute();
  await db
    .updateTable("worlds")
    .set({ dungeon_portals: "enabled" })
    .where((eb) =>
      eb.or([
        eb("terrain_generator", "is", null),
        eb("terrain_generator", "not like", "test\\_%"),
      ]),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("dungeon_portals").execute();
}
