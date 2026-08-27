// 00009-world-mob-spawning.ts
//
// Per-world mob spawning setting: 'standard' worlds spawn mobs near living
// players on the normal interval, 'peaceful' worlds never spawn mobs at all —
// so a world can be kept free of damage-dealing mobs (e.g. the hardcoded test
// worlds, which exercise non-combat mechanics). Every existing world keeps
// spawning mobs the way it always has, hence the 'standard' default.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("mob_spawning", "text", (col) =>
      col.notNull().defaultTo("standard"),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("mob_spawning").execute();
}
