// ICharacterStateStore.ts
//
// The persistence surface for what a character carries between visits to
// the game server (inventory, stats, vitals, location — see
// packages/lorahworld-common/src/player/persisted-character-state.ts).
// Read by the WorldManager when resolving a join; written by the world
// persistence queue as players leave. An interface so tests can inject an
// in-memory fake instead of Postgres.

import type { PersistedCharacterState } from "@lorahworld/common/player";

export interface ICharacterStateStore {
  /** What the character last saved, or null when they have never left a world. */
  get(character_id: string): Promise<PersistedCharacterState | null>;
  /** Replace what the character carries. Idempotent. */
  save(character_id: string, state: PersistedCharacterState): Promise<void>;
}
