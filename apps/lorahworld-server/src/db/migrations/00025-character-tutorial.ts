// 00025-character-tutorial.ts
//
// The tutorial world (see packages/lorahworld-common/src/Tutorial):
//
// - `characters.tutorial`: where a character stands with the tutorial —
//   'pending' (they are sent into it on their next join), 'completed' (they
//   stepped through its rift) or 'skipped' (they went to the main game
//   without it). New characters start 'pending'. Characters that already
//   have a character_states row have played before the tutorial existed and
//   are marked 'skipped', so nobody already out in the world is pulled back
//   into it; the rest have never entered a world and get the tutorial on
//   their first join.
// - `character_states.tutorial`: a character's place in the tutorial (the
//   step they are on) when they left the tutorial world partway; null
//   everywhere else.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("characters")
    .addColumn("tutorial", "text", (col) => col.notNull().defaultTo("pending"))
    .execute();
  await db
    .updateTable("characters")
    .set({ tutorial: "skipped" })
    .where("id", "in", db.selectFrom("character_states").select("character_id"))
    .execute();
  await db.schema
    .alterTable("character_states")
    .addColumn("tutorial", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("character_states").dropColumn("tutorial").execute();
  await db.schema.alterTable("characters").dropColumn("tutorial").execute();
}
