// ICharacterStore.ts
//
// The character persistence surface consumed by the socket handlers (character
// CRUD) and the WorldManager (resolving the character a join request names).
// An interface so tests can inject an in-memory fake instead of Postgres.

import type { Character, PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type {
  CharacterTutorialOutcome,
  CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";

export interface ICreateCharacterInput {
  owner_uid: string;
  name: string;
  appearance: PlayerAppearanceDefinition;
}

export interface IUpdateCharacterAppearanceInput {
  character_id: string;
  owner_uid: string;
  appearance: PlayerAppearanceDefinition;
}

export interface IDeleteCharacterInput {
  character_id: string;
  owner_uid: string;
}

export interface ICharacterStore {
  /** All characters owned by the given user. */
  listForUser(owner_uid: string): Promise<readonly Character[]>;
  /** The character with the given id, or null when it does not exist. */
  get(character_id: string): Promise<Character | null>;
  /** Create a character; rejects with CharacterNameTakenError on a name clash. */
  create(input: ICreateCharacterInput): Promise<Character>;
  /**
   * Replace a character's appearance. Returns the updated character, or null
   * when the character does not exist or is not owned by `owner_uid`.
   */
  updateAppearance(
    input: IUpdateCharacterAppearanceInput,
  ): Promise<Character | null>;
  /**
   * Permanently delete a character. Returns the deleted character's last
   * stored state, or null when the character does not exist or is not owned by
   * `owner_uid`.
   */
  delete(input: IDeleteCharacterInput): Promise<Character | null>;
  /**
   * Where the character stands with the tutorial ('pending' for a new
   * character), or null when the character does not exist.
   */
  getTutorialStatus(character_id: string): Promise<CharacterTutorialStatus | null>;
  /**
   * Mark a pending character done with the tutorial (completed through its
   * rift, or skipped) and wipe what they carry, so their next join starts
   * afresh. Resolves whether this call finished them (false when they were
   * not pending, or do not exist).
   */
  finishTutorial(character_id: string, outcome: CharacterTutorialOutcome): Promise<boolean>;
}
