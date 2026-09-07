// 00012-world-mob-despawning.ts
//
// Per-world mob despawning setting: 'distant' worlds cull mobs that have
// been far from every player for a while (freeing their slot under the mob
// cap for a spawn near whoever is actually playing — the right call for a
// roaming overworld), 'never' worlds keep every mob until it is killed
// (dungeon-style maps where clearing every monster is the point). Existing
// worlds are overworlds, hence the 'distant' default.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("worlds")
    .addColumn("mob_despawning", "text", (col) =>
      col.notNull().defaultTo("distant"),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("worlds").dropColumn("mob_despawning").execute();
}
