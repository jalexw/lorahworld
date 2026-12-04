// broadcast-players.ts
//
// The players' part of the broadcast (the `broadcast.players` span): where
// each player is (`playerMoved` — nobody learns where an unseen player is
// but themselves) and each player's state (`playerStateUpdated`).

import printVector from "@/utils/printCoordinates";
import type { IBroadcastContext } from "./broadcast-context";
import { playerMovementEvent } from "./player-movement-event";
import { playerStateEvent } from "./player-state-event";
import { whereaboutsAudience } from "./whereabouts-audience";

const DEBUG_BROADCAST_PLAYER_POSITION = false as const satisfies boolean;

export function broadcastPlayers(ctx: IBroadcastContext): void {
  const { broadcaster, state, server_tick } = ctx;
  for (const player of Object.values(state.player_positions ?? {})) {
    const event = playerMovementEvent(ctx, player.uid);
    if (!event) {
      continue;
    }
    if (DEBUG_BROADCAST_PLAYER_POSITION) {
      ctx.logger.verbose(
        `Broadcasting player '${player.uid}' position at tick '${server_tick}': ${printVector(event.position)}`,
      );
    }
    broadcaster.playerMoved(event, whereaboutsAudience(state, player.uid));
  }

  for (const player of Object.values(state.player_states ?? {})) {
    const event = playerStateEvent(state, player.uid, server_tick);
    if (event) {
      broadcaster.playerStateUpdated(event);
    }
  }
}
