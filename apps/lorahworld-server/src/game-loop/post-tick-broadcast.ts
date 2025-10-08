import type LorahworldServer from "@/lorahworld-server";
import type { ILorahworldServerGameState } from "@/game-state";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import type { AnnouncePlayerJoinedEvent } from "@lorahworld/common/JoinGameRequest";
import { verbose } from "@/utils/logger";

export interface IPostTickBroadcastOptions {
  server: LorahworldServer;
  state: ILorahworldServerGameState;
  timestamp: number;
  newPlayers: Set<string>; // set of usernames of players spawned this tick
}

export default function postTickBroadcast({
  server,
  state,
  timestamp,
  ...opts
}: IPostTickBroadcastOptions): void {
  function broadcastNewPlayerJoinedEvent(username: string): void {
    verbose(`Emitting event for new player joining the server: '${username}'`);
    server.emit("playerJoined", {
      appearance: state.player_appearances[username]!,
      spawn_location: state.player_spawn_locations[username]!,
      username,
    } satisfies AnnouncePlayerJoinedEvent);
  }

  function broadcastPlayerPosition(username: string): void {
    if (!username || !state.player_positions[username]) {
      return;
    }
    const position = state.player_positions[username].position;
    const velocity = state.player_positions[username].velocity;
    server.emit("playerMoved", {
      animation: "walking",
      position,
      velocity,
      username,
      timestamp,
    } satisfies PlayerMovementEvent);
  }

  for (const newPlayerUsername of opts.newPlayers.values()) {
    broadcastNewPlayerJoinedEvent(newPlayerUsername);
  }

  for (const player of Object.values(state.player_positions)) {
    broadcastPlayerPosition(player.username);
  }
}
