import type { Kysely } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { CharacterTutorialOutcome } from "@lorahworld/common/Tutorial";

export interface IFinishCharacterTutorialOpts {
  character_id: string;
  outcome: CharacterTutorialOutcome;
}

/**
 * Mark a character done with the tutorial — and wipe what they carried, so
 * they set out into the world afresh: their character_states row (the
 * tutorial's kit, its skill experience, their place in the vale) is deleted
 * in the same transaction, and their next join starts from nothing like a
 * brand new character's. Only a 'pending' character is changed (finishing
 * is once and for good); returns whether this call finished them.
 */
export default async function finishCharacterTutorial(
  db: Kysely<LorahworldServerDatabaseTables>,
  { character_id, outcome }: IFinishCharacterTutorialOpts,
): Promise<boolean> {
  return await db.transaction().execute(async (trx): Promise<boolean> => {
    const updated = await trx
      .updateTable("characters")
      .set({ tutorial: outcome })
      .where("id", "=", character_id)
      .where("tutorial", "=", "pending")
      .executeTakeFirst();
    if (Number(updated.numUpdatedRows) === 0) {
      return false;
    }
    await trx
      .deleteFrom("character_states")
      .where("character_id", "=", character_id)
      .execute();
    return true;
  });
}
