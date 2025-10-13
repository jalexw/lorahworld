// post-tick-broadcast.ts

import type LorahworldServer from "@/lorahworld-server";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import type { AnnouncePlayerJoinedEvent } from "@lorahworld/common/JoinGameRequest";
import { verbose } from "@/utils/logger";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

export interface IPostTickBroadcastOptions {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  timestamp: number;
  newPlayers: Set<string>; // set of usernames of players spawned this tick
}

export default function postTickBroadcast({
  broadcaster,
  state,
  timestamp,
  ...opts
}: IPostTickBroadcastOptions): void {
  function broadcastNewPlayerJoinedEvent(username: string): void {
    verbose(`Emitting event for new player joining the server: '${username}'`);
    const appearance = state.player_appearances[username];
    if (!appearance) {
      throw new Error(
        `Failed to load player appearance definition for player: '${username}'`,
      );
    }
    const spawn_location = state.player_spawn_locations[username];
    if (!spawn_location) {
      throw new Error(
        `Failed to load spawn location for player: '${username}'`,
      );
    }
    broadcaster.playerJoined({
      username,
      appearance,
      spawn_location,
    } satisfies AnnouncePlayerJoinedEvent);
  }

  function broadcastPlayerPosition(username: string): void {
    if (!username || !state.player_positions[username]) {
      return;
    }
    const position = state.player_positions[username].position;
    const velocity = state.player_positions[username].velocity;
    const event: PlayerMovementEvent = {
      animation: "walking",
      position,
      velocity,
      username,
      timestamp,
    };
    broadcaster.playerMoved(event);
  }

  for (const newPlayerUsername of opts.newPlayers.values()) {
    broadcastNewPlayerJoinedEvent(newPlayerUsername);
  }

  if (typeof state.player_positions === "object" && !!state.player_positions) {
    for (const player of Object.values(state.player_positions)) {
      broadcastPlayerPosition(player.username);
    }
  }
}
