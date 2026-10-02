import type {
  ColumnType,
  Insertable,
  JSONColumnType,
  Selectable,
  Updateable,
} from "@schemavaults/dbh";

/**
 * One row per dungeon world (see packages/lorahworld-common/src/Dungeons):
 * which dungeon it is, where its exit rift leads, and how far it has been
 * cleared. Written when the first adventurer steps through the rift into it;
 * deleted with the world (ON DELETE CASCADE).
 */
export interface WorldDungeonsTable {
  /** The dungeon world (worlds.id). */
  world_id: string;
  dungeon_type_id: string;
  /** The world the exit rift leads back to; no foreign key. */
  return_world_id: string;
  /** Where in that world a player leaving through the exit stands. */
  return_position: JSONColumnType<[number, number, number]> | null;
  /** Roster spawn ids of the monsters slain so far. */
  slain_spawn_ids: JSONColumnType<number[]>;
  /** When the last monster fell (the dungeon was cleared); null until then. */
  cleared_at: ColumnType<Date | null, string | null | undefined, string | null>;
  created_at: ColumnType<Date, string | undefined, string | undefined>;
}

export type WorldDungeonsTableRow = Selectable<WorldDungeonsTable>;
export type NewWorldDungeonsTableRow = Insertable<WorldDungeonsTable>;
export type WorldDungeonsTableRowUpdate = Updateable<WorldDungeonsTable>;
