// 00002-world-terrain.ts
//
// Adds the world_terrain table: persisted terrain definitions (flat tiles,
// ramps, and cliff faces) keyed by world and chunk coordinates. Chunks are
// generated lazily as players roam and saved here so worlds survive server
// restarts.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("world_terrain")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("world_id", "text", (col) =>
      col.notNull().references("worlds.id").onDelete("cascade"),
    )
    .addColumn("chunk_x", "integer", (col) => col.notNull())
    .addColumn("chunk_y", "integer", (col) => col.notNull())
    .addColumn("geometry_type", "text", (col) => col.notNull())
    .addColumn("terrain_type", "text", (col) => col.notNull())
    .addColumn("definition", "jsonb", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();

  await db.schema
    .createIndex("world_terrain_world_chunk_idx")
    .on("world_terrain")
    .columns(["world_id", "chunk_x", "chunk_y"])
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropIndex("world_terrain_world_chunk_idx").execute();
  await db.schema.dropTable("world_terrain").execute();
}
