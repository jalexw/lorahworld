// GameStateLogs.ts
//
// What the game state builder records while it mutates the state, one buffer
// per kind of happening. The simulation steps write into them through the
// callbacks `to(name)` hands out; the tick pipeline drains each once per tick
// and turns the entries into broadcasts, persistence and replies.

import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { TAdminPlayerCommandResult } from "../admin-player-commands";
import type { IPlayerStateSnapshot } from "../player-persistence";
import type { TDungeonLogEntry } from "../simulation/dungeon";
import type { TTutorialLogEntry } from "../simulation/tutorial";
import type { TNpcLogEntry } from "../simulation/npcs";
import type { TEmoteLogEntry } from "../simulation/emotes";
import type { TSpawnPointLogEntry } from "../simulation/spawn-points";
import type { TFishingLogEntry } from "../simulation/fishing";
import type { TQuestLogEntry } from "../simulation/quests";

/** Each log's entry type, by the log's name. */
export interface IGameStateLogEntries {
  /**
   * Combat happenings (damage dealt, projectiles spawned/removed, mobs
   * dying); turned into broadcast events — see {@link TCombatLogEntry}.
   */
  combat: TCombatLogEntry;
  /** Block-grid happenings (placements, breaks); for broadcast + persistence. */
  blockEdit: TBlockEditLogEntry;
  /** Inventory and dropped-item happenings (slots changed, drops spawned / moved / collected). */
  inventory: TInventoryLogEntry;
  /** One answer per admin per-player command (heal, give item), routed back to the admin who asked. */
  adminResult: TAdminPlayerCommandResult;
  /**
   * What departing players carried (inventory, stats, vitals, location),
   * recorded as they leave, so the server can persist it for the
   * character's next join.
   */
  playerSnapshot: IPlayerStateSnapshot;
  /**
   * Dungeon happenings (a dungeon's progress, rifts opening and closing in an
   * overworld, lines for the chat); for persistence, broadcast and the
   * server's bookkeeping of which dungeons are reachable.
   */
  dungeon: TDungeonLogEntry;
  /**
   * Tutorial happenings (a player finishing a step or knocking a training
   * dummy down towards one, lines for one player's chat).
   */
  tutorial: TTutorialLogEntry;
  /** Where players' conversations with NPCs stand (a node shown, a talk ended). */
  npc: TNpcLogEntry;
  /** Emotes players acted out (see simulation/emotes/). */
  emote: TEmoteLogEntry;
  /** Spawn points made, lost or to be told (see simulation/spawn-points/). */
  spawnPoint: TSpawnPointLogEntry;
  /** Fishing lines cast, biting, reeled in or lost (see simulation/fishing/). */
  fishing: TFishingLogEntry;
  /** Quest logs changed and quest lines for a player's chat (see simulation/quests/). */
  quest: TQuestLogEntry;
}

export type TGameStateLogName = keyof IGameStateLogEntries;

/** What draining the named log returns. */
export type TDrainedLog<K extends TGameStateLogName> = readonly IGameStateLogEntries[K][];

type TGameStateLogBuffers = {
  [K in TGameStateLogName]: IGameStateLogEntries[K][];
};

function emptyBuffers(): TGameStateLogBuffers {
  return {
    combat: [],
    blockEdit: [],
    inventory: [],
    adminResult: [],
    playerSnapshot: [],
    dungeon: [],
    tutorial: [],
    npc: [],
    emote: [],
    spawnPoint: [],
    fishing: [],
    quest: [],
  };
}

export class GameStateLogs {
  private readonly buffers: TGameStateLogBuffers = emptyBuffers();

  public push<K extends TGameStateLogName>(name: K, entry: IGameStateLogEntries[K]): void {
    this.buffers[name].push(entry);
  }

  /**
   * A callback recording into the named log — what a simulation step's
   * `log` / `logInventory` / … option is given. It looks the buffer up on
   * every call, so it keeps working across drains.
   */
  public to<K extends TGameStateLogName>(name: K): (entry: IGameStateLogEntries[K]) => void {
    return (entry: IGameStateLogEntries[K]): void => {
      this.push(name, entry);
    };
  }

  /** Everything recorded in the named log since its last drain, emptying it. */
  public drain<K extends TGameStateLogName>(name: K): TDrainedLog<K> {
    const entries: IGameStateLogEntries[K][] = this.buffers[name];
    this.buffers[name] = [];
    return entries;
  }
}

export default GameStateLogs;
