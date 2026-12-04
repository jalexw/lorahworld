// broadcast-context.ts
//
// What every part of the post-tick broadcast is handed: the world's
// broadcaster, its state as the tick left it (read, never written) and the
// tick's stamps — built once a tick by `createBroadcastContext`. Each part
// takes the `Pick` of it that it reads.

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IGameTickStateBroadcaster } from "../IGameTickStateBroadcaster";
import type { IPostTickBroadcastOptions } from "./IPostTickBroadcastOptions";

export interface IBroadcastContext {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  logger: ILogger;
  /** Who is in the world after the tick: nobody who left this tick is told anything. */
  users: readonly string[];
  /** The tick just simulated. */
  server_tick: number;
  /** The tick's timestamp: the `server_timestamp` its events carry. */
  timestamp: number;
  /** The wall clock as the broadcast began (the world player list's stamp). */
  server_timestamp: number;
  /** Unix ms the world's clock started at; world time is real time since. */
  world_time_epoch_ms: number;
  /** Players whose skills went out this tick: one snapshot each, however many changes. */
  skillsSent: Set<string>;
}

export function createBroadcastContext(
  options: IPostTickBroadcastOptions,
  now: number = Date.now(),
): IBroadcastContext {
  return {
    broadcaster: options.broadcaster,
    state: options.state,
    config: options.config,
    world_id: options.world_id,
    logger: options.logger,
    users: options.state.users,
    server_tick: options.state.server_tick,
    timestamp: options.timestamp,
    server_timestamp: now,
    world_time_epoch_ms: options.world_time_epoch_ms,
    skillsSent: new Set<string>(),
  };
}
