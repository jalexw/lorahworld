// 00001-worlds.ts
import type { Kysely } from "@schemavaults/dbh";

export async function up(
  db: Kysely<any>
): Promise<void> {
  await db.schema
    .createTable('worlds')
    .addColumn('id', 'text', col => col.primaryKey())
    .addColumn('name', 'text')
    .execute()
}

export async function down(
  db: Kysely<any>
): Promise<void> {
  await db.schema.dropTable('worlds').execute();
}
