// 00029-character-spawn-points.ts
//
// `character_states.spawn_points`: the beds a character has made their
// spawn point, one per world (a JSON array of `{ world_id, cell }` — see
// packages/lorahworld-common/src/player/spawn-points.ts). A death in a
// world where their bed still stands wakes them beside it. Null for none —
// every existing row, since there were no beds before.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .addColumn("spawn_points", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("character_states").dropColumn("spawn_points").execute();
}
