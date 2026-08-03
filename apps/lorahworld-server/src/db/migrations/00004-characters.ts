// 00004-characters.ts
//
// Replaces the usernames table with a characters table: each user (uid) may
// own multiple characters, each with a globally unique id and name and its own
// appearance configuration document.
import type { Kysely } from "@schemavaults/dbh";
import { sql } from "@/sql";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("characters")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("owner_uid", "uuid", (col) => col.notNull())
    .addColumn("name", "text", (col) => col.notNull().unique())
    .addColumn("appearance", "jsonb", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();

  await db.schema
    .createIndex("characters_owner_uid_idx")
    .on("characters")
    .column("owner_uid")
    .execute();

  // Usernames are replaced by per-character names.
  await db.schema.dropTable("usernames").execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("usernames")
    .addColumn("uid", "uuid", (col) => col.primaryKey())
    .addColumn("username", "text", (col) => col.notNull().unique())
    .execute();

  await db.schema.dropIndex("characters_owner_uid_idx").execute();
  await db.schema.dropTable("characters").execute();
}
