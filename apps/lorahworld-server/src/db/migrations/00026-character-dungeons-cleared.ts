// 00026-character-dungeons-cleared.ts
//
// `character_states.dungeons_cleared`: the dungeon types a character has
// cleared (a JSON array of dungeon type ids — see
// packages/lorahworld-common/src/Dungeons/cleared-dungeons.ts). The
// overworld's rifts read it: the Demon King's Castle only opens near a
// player who has cleared every other dungeon. Null for none — every
// existing row, since nothing was kept before.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .addColumn("dungeons_cleared", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("character_states").dropColumn("dungeons_cleared").execute();
}
