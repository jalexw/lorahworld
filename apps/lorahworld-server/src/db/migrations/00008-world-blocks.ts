// 00008-world-blocks.ts
//
// Adds the world_blocks table: voxel blocks on the world's integer lattice,
// one row per occupied cell. Rows come from two sources — chunk generation
// (tree trunks and canopies, written when a chunk is first generated) and
// player building (placeBlock / breakBlock socket events, which insert and
// delete rows as the world is edited). A cell holds at most one block, so
// (world_id, x, y, z) is the primary key.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("world_blocks")
    .addColumn("world_id", "text", (col) =>
      col.notNull().references("worlds.id").onDelete("cascade"),
    )
    .addColumn("x", "integer", (col) => col.notNull())
    .addColumn("y", "integer", (col) => col.notNull())
    .addColumn("z", "integer", (col) => col.notNull())
    .addColumn("block_type", "text", (col) => col.notNull())
    .addColumn("chunk_x", "integer", (col) => col.notNull())
    .addColumn("chunk_y", "integer", (col) => col.notNull())
    .addColumn("placed_by_uid", "uuid")
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .addPrimaryKeyConstraint("world_blocks_cell_pkey", [
      "world_id",
      "x",
      "y",
      "z",
    ])
    .execute();

  await db.schema
    .createIndex("world_blocks_world_chunk_idx")
    .on("world_blocks")
    .columns(["world_id", "chunk_x", "chunk_y"])
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropIndex("world_blocks_world_chunk_idx").execute();
  await db.schema.dropTable("world_blocks").execute();
}
