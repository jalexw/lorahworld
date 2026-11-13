// in-memory-state.ts
//
// What the in-memory storage holds, shared by its stores (a deleted world
// takes its dungeon record with it and is forgotten by the characters who
// stood in it; a deleted character takes what they carried).

import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type { Character, PersistedCharacterState } from "@lorahworld/common/player";
import type { CharacterTutorialStatus } from "@lorahworld/common/Tutorial";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";

export interface IStoredCharacter {
  character: Character;
  tutorial: CharacterTutorialStatus;
}

export interface IInMemoryStorageState {
  /** The wall clock (ms) new worlds' time starts from. */
  now: () => number;
  /** Mints character ids. */
  createId: () => string;
  worldsById: Map<WorldId, WorldDefinition>;
  dungeonsByWorldId: Map<WorldId, WorldDungeon>;
  /** In creation order, like the dedicated server lists them. */
  charactersById: Map<string, IStoredCharacter>;
  characterStatesById: Map<string, PersistedCharacterState>;
  adminUids: Set<string>;
}

export function createInMemoryStorageState(opts: {
  now: () => number;
  createId: () => string;
}): IInMemoryStorageState {
  return {
    ...opts,
    worldsById: new Map(),
    dungeonsByWorldId: new Map(),
    charactersById: new Map(),
    characterStatesById: new Map(),
    adminUids: new Set(),
  };
}
