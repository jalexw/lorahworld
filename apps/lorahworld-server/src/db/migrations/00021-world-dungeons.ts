// 00021-world-dungeons.ts
//
// Adds the world_dungeons table: what makes a world a dungeon. A row is
// written (beside the dungeon's `worlds` row) the first time someone steps
// through a rift into it, and read whenever the dungeon world boots:
// which dungeon it is (`dungeon_type_id`, see packages/lorahworld-common/
// src/Dungeons), where its exit rift leads (`return_world_id` — deliberately
// not a foreign key, the overworld may be deleted first — and the spot in
// front of the rift that led in, `return_position`), and its progress: the
// roster monsters slain so far and whether it is cleared. Deleting the
// dungeon world cascades the row away.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("world_dungeons")
    .addColumn("world_id", "text", (col) =>
      col.primaryKey().references("worlds.id").onDelete("cascade"),
    )
    .addColumn("dungeon_type_id", "text", (col) => col.notNull())
    .addColumn("return_world_id", "text", (col) => col.notNull())
    .addColumn("return_position", "jsonb")
    .addColumn("slain_spawn_ids", "jsonb", (col) =>
      col.notNull().defaultTo(sql`'[]'::jsonb`),
    )
    .addColumn("cleared_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable("world_dungeons").execute();
}
