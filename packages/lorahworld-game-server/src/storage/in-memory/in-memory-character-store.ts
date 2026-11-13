// in-memory-character-store.ts
//
// The characters and what each carries between visits, in memory — under
// the same rules as the dedicated server's `characters` and
// `character_states` tables: names are unique, only the owner changes or
// deletes a character, a deleted character keeps nothing, and finishing the
// tutorial (once, for good) starts the character afresh.

import type { Character, PersistedCharacterState } from "@lorahworld/common/player";
import type {
  CharacterTutorialOutcome,
  CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";
import CharacterNameTakenError from "@/characters/CharacterNameTakenError";
import type { ICharacterStateStore } from "@/characters/ICharacterStateStore";
import type {
  ICharacterStore,
  ICreateCharacterInput,
  IDeleteCharacterInput,
  IUpdateCharacterAppearanceInput,
} from "@/characters/ICharacterStore";
import type { IInMemoryStorageState, IStoredCharacter } from "./in-memory-state";

export function createInMemoryCharacterStore(memory: IInMemoryStorageState): ICharacterStore {
  const owned = (character_id: string, owner_uid: string): IStoredCharacter | null => {
    const stored: IStoredCharacter | undefined = memory.charactersById.get(character_id);
    return stored && stored.character.owner_uid === owner_uid ? stored : null;
  };
  return {
    listForUser: async (owner_uid: string): Promise<readonly Character[]> =>
      [...memory.charactersById.values()]
        .filter(({ character }): boolean => character.owner_uid === owner_uid)
        .map(({ character }): Character => structuredClone(character)),
    get: async (character_id: string): Promise<Character | null> => {
      const stored: IStoredCharacter | undefined = memory.charactersById.get(character_id);
      return stored ? structuredClone(stored.character) : null;
    },
    create: async (input: ICreateCharacterInput): Promise<Character> => {
      for (const { character } of memory.charactersById.values()) {
        if (character.name === input.name) {
          throw new CharacterNameTakenError(input.name);
        }
      }
      const character: Character = {
        character_id: memory.createId(),
        owner_uid: input.owner_uid,
        name: input.name,
        appearance: structuredClone(input.appearance),
      };
      memory.charactersById.set(character.character_id, { character, tutorial: "pending" });
      return structuredClone(character);
    },
    updateAppearance: async (input: IUpdateCharacterAppearanceInput): Promise<Character | null> => {
      const stored: IStoredCharacter | null = owned(input.character_id, input.owner_uid);
      if (!stored) {
        return null;
      }
      stored.character = {
        ...stored.character,
        appearance: structuredClone(input.appearance),
      };
      return structuredClone(stored.character);
    },
    delete: async (input: IDeleteCharacterInput): Promise<Character | null> => {
      const stored: IStoredCharacter | null = owned(input.character_id, input.owner_uid);
      if (!stored) {
        return null;
      }
      memory.charactersById.delete(input.character_id);
      memory.characterStatesById.delete(input.character_id);
      return stored.character;
    },
    getTutorialStatus: async (character_id: string): Promise<CharacterTutorialStatus | null> =>
      memory.charactersById.get(character_id)?.tutorial ?? null,
    finishTutorial: async (
      character_id: string,
      outcome: CharacterTutorialOutcome,
    ): Promise<boolean> => {
      const stored: IStoredCharacter | undefined = memory.charactersById.get(character_id);
      // Finishing is once and for good
      if (!stored || stored.tutorial !== "pending") {
        return false;
      }
      stored.tutorial = outcome;
      // They set out into the world afresh
      memory.characterStatesById.delete(character_id);
      return true;
    },
  };
}

export function createInMemoryCharacterStateStore(
  memory: IInMemoryStorageState,
): ICharacterStateStore {
  return {
    get: async (character_id: string): Promise<PersistedCharacterState | null> => {
      const state: PersistedCharacterState | undefined =
        memory.characterStatesById.get(character_id);
      return state ? structuredClone(state) : null;
    },
    save: async (character_id: string, state: PersistedCharacterState): Promise<void> => {
      // A character deleted meanwhile keeps nothing
      if (!memory.charactersById.has(character_id)) {
        return;
      }
      memory.characterStatesById.set(character_id, structuredClone(state));
    },
  };
}
