// 00003-usernames.ts
import type { Kysely } from "@schemavaults/dbh";

export async function up(
  db: Kysely<any>
): Promise<void> {
  await db.schema
    .createTable('usernames')
    .addColumn('uid', 'uuid', col => col.primaryKey())
    .addColumn('username', 'text', col => col.notNull().unique())
    .execute()
}

export async function down(
  db: Kysely<any>
): Promise<void> {
  await db.schema.dropTable('usernames').execute();
}
