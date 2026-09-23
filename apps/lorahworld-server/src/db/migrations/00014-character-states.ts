// 00014-character-states.ts
//
// Adds the character_states table: what a character carries between one
// visit to the game server and the next. One row per character that has
// ever left a world (written when they leave, or when the world they are in
// stops), read when they join again: their inventory and stat block as
// documents, and — when they were alive on the way out — the health and
// mana they left with plus the world and position they stood in. A row for
// a character that left dead keeps its inventory and stats but has null
// vitals / location, so the character comes back as a fresh spawn.
//
// The location is only honoured on a join into the same world (`world_id`
// deliberately has no foreign key: a deleted world clears it via
// clearCharacterStateLocationsInWorld rather than cascading the whole row,
// so the character keeps their pockets).
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("character_states")
    .addColumn("character_id", "uuid", (col) =>
      col.primaryKey().references("characters.id").onDelete("cascade"),
    )
    .addColumn("inventory", "jsonb", (col) => col.notNull())
    .addColumn("stats", "jsonb", (col) => col.notNull())
    .addColumn("health", "double precision")
    .addColumn("mana", "double precision")
    .addColumn("world_id", "text")
    .addColumn("position", "jsonb")
    .addColumn("saved_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();

  await db.schema
    .createIndex("character_states_world_id_idx")
    .on("character_states")
    .column("world_id")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropIndex("character_states_world_id_idx").execute();
  await db.schema.dropTable("character_states").execute();
}
