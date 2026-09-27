// 00017-character-equipment.ts
//
// What a character wears (see packages/lorahworld-common/src/Equipment):
// one item stack or null per equipment slot, stored as a document beside
// the inventory in character_states. Null for rows saved before equipment
// existed: such a character is granted the starter outfit (the cloth set
// dyed their appearance's default colours) on their next join, exactly
// like a character joining for the first time.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .addColumn("equipment", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .dropColumn("equipment")
    .execute();
}
