// DbCharacterStore.ts
//
// Postgres-backed ICharacterStore implementation used in production; thin
// wrapper over the db/queries/characters queries.

import type { Kysely } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { Character } from "@lorahworld/common/player";
import listCharactersForUser from "@/db/queries/characters/listCharactersForUser";
import getCharacterById from "@/db/queries/characters/getCharacterById";
import createCharacter from "@/db/queries/characters/createCharacter";
import updateCharacterAppearance from "@/db/queries/characters/updateCharacterAppearance";
import deleteCharacter from "@/db/queries/characters/deleteCharacter";
import getCharacterTutorialStatus from "@/db/queries/characters/getCharacterTutorialStatus";
import finishCharacterTutorial from "@/db/queries/characters/finishCharacterTutorial";
import type {
  CharacterTutorialOutcome,
  CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";
import type {
  ICharacterStore,
  ICreateCharacterInput,
  IDeleteCharacterInput,
  IUpdateCharacterAppearanceInput,
} from "@lorahworld/game-server/characters/ICharacterStore";

export class DbCharacterStore implements ICharacterStore {
  private readonly db: Kysely<LorahworldServerDatabaseTables>;

  public constructor(db: Kysely<LorahworldServerDatabaseTables>) {
    this.db = db;
  }

  public listForUser(owner_uid: string): Promise<readonly Character[]> {
    return listCharactersForUser(this.db, owner_uid);
  }

  public get(character_id: string): Promise<Character | null> {
    return getCharacterById(this.db, character_id);
  }

  public create(input: ICreateCharacterInput): Promise<Character> {
    return createCharacter(this.db, input);
  }

  public updateAppearance(
    input: IUpdateCharacterAppearanceInput,
  ): Promise<Character | null> {
    return updateCharacterAppearance(this.db, input);
  }

  public delete(input: IDeleteCharacterInput): Promise<Character | null> {
    return deleteCharacter(this.db, input);
  }

  public getTutorialStatus(character_id: string): Promise<CharacterTutorialStatus | null> {
    return getCharacterTutorialStatus(this.db, character_id);
  }

  public finishTutorial(
    character_id: string,
    outcome: CharacterTutorialOutcome,
  ): Promise<boolean> {
    return finishCharacterTutorial(this.db, { character_id, outcome });
  }
}

export default DbCharacterStore;
