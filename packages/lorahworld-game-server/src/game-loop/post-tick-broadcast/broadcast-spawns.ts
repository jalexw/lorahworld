// broadcast-spawns.ts
//
// Spawns: each player spawned into the world this tick (`playerSpawned`)
// and each spawn scheduled ahead (`playerSpawnScheduled`, the respawn
// countdown) — an unseen player's to themselves alone.

import type {
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/SocketEvents";
import type { IBroadcastContext } from "./broadcast-context";
import gatherUpcomingSpawns from "./gather-upcoming-spawns";
import { whereaboutsAudience } from "./whereabouts-audience";

type TSpawnContext = Pick<IBroadcastContext, "broadcaster" | "state" | "world_id" | "timestamp" | "logger">;

export function announcePlayersSpawned(ctx: TSpawnContext, justSpawnedPlayers: ReadonlySet<string>): void {
  const { state } = ctx;
  for (const uid of justSpawnedPlayers) {
    console.assert(
      state.player_spawn_locations[uid],
      "Expected a spawn location to be set if player was spawned this tick!",
    );
    console.assert(
      state.player_scheduled_spawns[uid],
      "Expected a spawn time to be set if player was spawned this tick!",
    );
    ctx.logger.verbose(`Emitting event for player '${uid}' spawning into game...`);
    const spawn_location = state.player_spawn_locations[uid];
    if (!spawn_location) {
      throw new Error(`Failed to load spawn location for player: '${uid}'`);
    }
    ctx.broadcaster.playerSpawned(
      {
        uid,
        type: "playerSpawned",
        spawn_location,
        world: ctx.world_id,
        spawn_time: state.server_tick,
        spawn_timestamp: ctx.timestamp,
      } satisfies AnnouncePlayerSpawnedEvent,
      whereaboutsAudience(state, uid),
    );
  }
}

export function announceUpcomingSpawns(ctx: TSpawnContext): void {
  const { state, logger } = ctx;
  for (const uid of gatherUpcomingSpawns(state)) {
    const spawn_time = state.player_scheduled_spawns[uid];
    if (!spawn_time) {
      throw new Error(`Failed to load spawn time for player: '${uid}'`);
    }
    logger.verbose(
      `Emitting event for a spawn time for player '${uid}' being scheduled for server tick '${spawn_time}' (current tick: '${state.server_tick}')...`,
    );
    const spawn_location: [number, number, number] | undefined = state.player_spawn_locations[uid];
    if (!spawn_location) {
      logger.error(
        `Failed to load spawn location for player '${uid}'-- despite them allegedly just having a spawn scheduled!?`,
      );
      throw new Error(`Failed to load spawn location for player with scheduled spawn!`);
    }
    ctx.broadcaster.playerSpawnScheduled(
      {
        uid,
        type: "playerSpawnScheduled",
        world: ctx.world_id,
        spawn_location,
        spawn_time,
      } satisfies AnnouncePlayerSpawnScheduledEvent,
      whereaboutsAudience(state, uid),
    );
  }
}
