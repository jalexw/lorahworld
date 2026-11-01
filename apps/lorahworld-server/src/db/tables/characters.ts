import type {
  ColumnType,
  Insertable,
  JSONColumnType,
  Selectable,
  Updateable,
} from "@schemavaults/dbh";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { CharacterTutorialStatus } from "@lorahworld/common/Tutorial";

/**
 * One row per playable character. A user (uid) may own many characters; both
 * the character id and the character name are unique across the game server.
 * Each character stores its own appearance configuration.
 */
export interface CharactersTable {
  /** Character UUID */
  id: string;
  /** uid of the user (sign-in) that owns this character */
  owner_uid: string;
  /** Globally unique character name shown to other players */
  name: string;
  /** The character's appearance configuration document */
  appearance: JSONColumnType<PlayerAppearanceDefinition>;
  /**
   * Where the character stands with the tutorial (migration 00025):
   * 'pending' until they are through it, then 'completed' or 'skipped'.
   */
  tutorial: ColumnType<CharacterTutorialStatus, CharacterTutorialStatus | undefined, CharacterTutorialStatus>;
  created_at: ColumnType<Date, string | undefined, never>;
}

export type CharactersTableRow = Selectable<CharactersTable>;
export type NewCharactersTableRow = Insertable<CharactersTable>;
export type CharactersTableRowUpdate = Updateable<CharactersTable>;
