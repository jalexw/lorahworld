import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { IGameTickHooks } from "./IGameTickHooks";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { TGameTickInput } from "./TGameTickInput";
import type { TerrainQueryQueue } from "./terrain-queries";
import type { BroadcastInterest } from "./interest";

export interface IGameTickRunOptions {
  inputs: readonly TGameTickInput[];
  // Terrain queries received from clients since the last tick
  terrain_queries?: readonly StampedQueryTerrainRequest[];
  server_config: LorahworldServerConfig;
  world_id: WorldId;
  // The terrain generator id the world is stored with (worlds row is
  // authoritative); falls back to config.default_terrain_generator when unset.
  terrain_generator?: string;
  // Unix timestamp (ms) the world's clock started at; the tick's timeSync
  // broadcast reports world time as real time elapsed since this epoch.
  world_time_epoch_ms: number;
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  logger: ILogger
  // Pass hooks that can run at specific points in the tick cycle
  hooks?: IGameTickHooks;
  // Enable additional debug logging or behaviour
  debug?: boolean;
  // Milliseconds of spare tick time to spend generating the chunks just
  // beyond each player's pushed square (see preload-chunks.ts); 0 / unset =
  // no preloading (tests count generated chunks exactly)
  chunk_preload_budget_ms?: number;
  // The chunks clients' terrain queries still owe, kept across ticks by the
  // game loop (see terrain-queries/); unset = a fresh queue each tick
  terrain_query_queue?: TerrainQueryQueue;
  // Milliseconds a tick may spend answering terrain queries; unset = every
  // query is answered in full in the tick it arrives in (tests)
  terrain_query_budget_ms?: number;
  // Who was in range of whom, kept across ticks by the game loop so each
  // player is sent only what is near them (see interest/); unset = a fresh
  // one each tick, which sends every player's state every tick (tests)
  broadcast_interest?: BroadcastInterest;
}
