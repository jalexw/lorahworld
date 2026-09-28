// 00018-character-skills.ts
//
// A character's skill tree progress (see packages/lorahworld-common/src/
// SkillTrees): the experience earned and the skills learned in each tree,
// stored as a document beside the inventory in character_states. Null for
// rows saved before skill trees existed: such a character starts every
// tree fresh, exactly like one joining for the first time.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .addColumn("skills", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .dropColumn("skills")
    .execute();
}
