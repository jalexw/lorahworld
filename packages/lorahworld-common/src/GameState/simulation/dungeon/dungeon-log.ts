// dungeon-log.ts
//
// What the dungeon steps record for the tick pipeline (drained like the
// combat log): a dungeon's progress changing (to save and to show), chat
// lines for the players it concerns, and rifts opening and closing in an
// overworld (so the server knows which dungeon worlds can still be reached).

import type { WorldId } from "@/WorldDefinition";
import type { DungeonTypeId } from "@/Dungeons/DungeonType";
import type { WorldDungeonProgress } from "@/Dungeons/DungeonState";

/** A dungeon's slain roster or cleared flag changed this tick. */
export type TDungeonProgressLogEntry = {
  kind: "dungeonProgress";
  progress: WorldDungeonProgress;
};

/**
 * A line for the chat, from the world itself: to the given players, or to
 * everyone in the world when `to_uids` is absent.
 */
export type TDungeonWorldMessageLogEntry = {
  kind: "worldMessage";
  message: string;
  to_uids?: readonly string[];
};

/** A rift to a dungeon world tore open in this world. */
export type TDungeonPortalOpenedLogEntry = {
  kind: "dungeonPortalOpened";
  dungeon_world_id: WorldId;
  dungeon_type_id: DungeonTypeId;
};

/** A rift to a dungeon world closed (its time ran out, or it was shut). */
export type TDungeonPortalClosedLogEntry = {
  kind: "dungeonPortalClosed";
  dungeon_world_id: WorldId;
};

export type TDungeonLogEntry =
  | TDungeonProgressLogEntry
  | TDungeonWorldMessageLogEntry
  | TDungeonPortalOpenedLogEntry
  | TDungeonPortalClosedLogEntry;

/** What the dungeon steps operate on; mirrors ICombatSimulationOpts. */
export interface IDungeonSimulationOptsBase {
  /** Records a dungeon happening for this tick's pipeline. */
  log: (entry: TDungeonLogEntry) => void;
  /**
   * Told who took part (not a spectator or map editor) as a dungeon's
   * objective is met — their quests count the clear.
   */
  onDungeonCleared?: (uids: readonly string[]) => void;
}
