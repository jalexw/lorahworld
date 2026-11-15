// DbCharacterStateStore.ts
//
// Postgres-backed ICharacterStateStore used in production; thin wrapper over
// the db/queries/character-states queries.

import type { Kysely } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { PersistedCharacterState } from "@lorahworld/common/player";
import getCharacterState from "@/db/queries/character-states/getCharacterState";
import saveCharacterState from "@/db/queries/character-states/saveCharacterState";
import type { ICharacterStateStore } from "@lorahworld/game-server/characters/ICharacterStateStore";

export class DbCharacterStateStore implements ICharacterStateStore {
  private readonly db: Kysely<LorahworldServerDatabaseTables>;

  public constructor(db: Kysely<LorahworldServerDatabaseTables>) {
    this.db = db;
  }

  public get(character_id: string): Promise<PersistedCharacterState | null> {
    return getCharacterState(this.db, character_id);
  }

  public save(
    character_id: string,
    state: PersistedCharacterState,
  ): Promise<void> {
    return saveCharacterState(this.db, { character_id, state });
  }
}

export default DbCharacterStateStore;
