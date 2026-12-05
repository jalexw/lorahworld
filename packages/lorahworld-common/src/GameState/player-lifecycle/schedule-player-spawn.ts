// schedule-player-spawn.ts
//
// Scheduling a player's spawn: where they will stand (where they left off, by
// their bed, or the world's spawn) and on which tick, plus which dead
// players' spawns fall due this tick.

import type { ILogger } from "@/ILogger";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { worldCollisionForGameState } from "../ground-sampler";
import {
  generateSpawnLocationForWorld,
  getPlayerSpawnPoints,
  resolveBedSpawn,
  type TSpawnPointLogEntry,
} from "../simulation";

type TSpawnLocation = [number, number, number];

export interface IScheduleSpawnOpts {
  state: ILorahworldServerGameState;
  config: Pick<LorahworldServerConfig, "chunk_size" | "respawn_time" | "debug">;
  logger: ILogger;
  /** Told when the player's bed turns out to be gone (it is forgotten). */
  logSpawnPoint: (entry: TSpawnPointLogEntry) => void;
}

const formatLocation = ([x, y, z]: TSpawnLocation): string =>
  `(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`;

/** Beside the player's bed here, or null for none (a gone bed is forgotten). */
export function bedSpawnLocation(
  opts: Omit<IScheduleSpawnOpts, "logger">,
  uid: string,
): TSpawnLocation | null {
  const { state } = opts;
  if (getPlayerSpawnPoints(state, uid).length === 0) {
    return null;
  }
  const bed = resolveBedSpawn(
    state,
    worldCollisionForGameState(state, opts.config.chunk_size),
    uid,
    getPlayerCollisionBody(state.player_appearances[uid]),
    opts.logSpawnPoint,
  );
  return bed?.kind === "bed" ? bed.position : null;
}

/**
 * The state with the player's spawn scheduled `time_ahead` ticks from now
 * (the configured respawn time by default), as a new top-level object for
 * the caller to store. A rejoining character comes back where they stood
 * (see player_resume_states); anyone else wakes by their bed here if they
 * have one (see simulation/spawn-points/), or gets the world's spawn — a
 * dungeon's entry hall, or a random spot near the overworld's origin.
 */
export function schedulePlayerSpawn(
  opts: IScheduleSpawnOpts,
  uid: string,
  time_ahead?: number | undefined,
): ILorahworldServerGameState {
  const { state, config, logger } = opts;
  if (typeof uid !== "string" || !uid) {
    throw new TypeError("Expected first argument to be a uid (as a string!)");
  }
  const users: Set<string> = new Set(state.users);
  if (!users.has(uid)) {
    throw new Error(
      `Player '${uid}' not found in users list! Cannot schedule them to be spawned!`,
    );
  }

  const spawn_location: TSpawnLocation =
    state.player_resume_states[uid]?.position ??
    bedSpawnLocation(opts, uid) ??
    generateSpawnLocationForWorld(state);
  logger.verbose(`Generated spawn location for player '${uid}':${formatLocation(spawn_location)}`);

  const TIME_AHEAD: number = typeof time_ahead === "number" ? time_ahead : config.respawn_time;
  if (
    typeof TIME_AHEAD !== "number" ||
    isNaN(TIME_AHEAD) ||
    !Number.isInteger(TIME_AHEAD) ||
    TIME_AHEAD < 0
  ) {
    throw new TypeError("Expected 'TIME_AHEAD' to be a non-negative integer!");
  }

  const spawn_time: number = state.server_tick + TIME_AHEAD;
  if (config.debug) {
    logger.verbose(
      `Scheduled player '${uid}' for spawn at ${formatLocation(spawn_location)}` +
        `(scheduled at: '${spawn_time}') (current time: '${state.server_tick}')`,
    );
  }
  return {
    ...state,
    player_spawn_locations: { ...state.player_spawn_locations, [uid]: spawn_location },
    player_scheduled_spawns: { ...state.player_scheduled_spawns, [uid]: spawn_time },
    users: [...users.values()],
  };
}

/**
 * The dead players whose scheduled spawn is this very tick — each checked to
 * have a spot to spawn at.
 */
export function playersDueToSpawn(
  state: ILorahworldServerGameState,
  deadPlayers: Iterable<string>,
): Set<string> {
  const due: Set<string> = new Set<string>();
  for (const uid of deadPlayers) {
    if (state.player_scheduled_spawns[uid] === state.server_tick) {
      due.add(uid);
    }
  }
  for (const uid of due) {
    if (!state.player_spawn_locations[uid]) {
      throw new Error("Expected a spawn location to be set if this point was reached!");
    }
  }
  return due;
}
