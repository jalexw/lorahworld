// 00030-character-quests.ts
//
// `character_states.quests`: a character's quest log — the quests they
// have taken on from the villagers, with their progress, and those they
// have handed in (a JSON `{ active, completed }` — see
// packages/lorahworld-common/src/Quests/QuestLog.ts). Null for none —
// every existing row, since there were no quests before.
import type { Kysely } from "@schemavaults/dbh";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("character_states")
    .addColumn("quests", "jsonb")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("character_states").dropColumn("quests").execute();
}
