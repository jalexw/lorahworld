// broadcast-players.ts
//
// The players' part of the broadcast (the `broadcast.players` span): where
// each player is (`playerMoved`) and each player's state
// (`playerStateUpdated`), to the players in range of them (see
// ../interest/) — where a player is to nobody but themselves while nobody
// else may see them, and their state only when it has changed, or to
// whoever just came into range of them.

import printVector from "@/utils/printCoordinates";
import { audienceFor, type BroadcastInterest, type IInterestUpdate } from "../interest";
import type { IBroadcastContext } from "./broadcast-context";
import { playerMovementEvent } from "./player-movement-event";
import { playerStateEvent, playerStateFingerprint } from "./player-state-event";
import { whereaboutsAudience } from "./whereabouts-audience";

const DEBUG_BROADCAST_PLAYER_POSITION = false as const satisfies boolean;

export function broadcastPlayers(
  ctx: IBroadcastContext,
  interest: IInterestUpdate,
  memory: BroadcastInterest,
): void {
  const { broadcaster, state, server_tick, users } = ctx;
  for (const player of Object.values(state.player_positions ?? {})) {
    const event = playerMovementEvent(ctx, player.uid);
    if (!event) {
      continue;
    }
    // An unseen player's whereabouts are theirs alone, near anyone or not
    const audience =
      whereaboutsAudience(state, player.uid) ??
      audienceFor(interest.playerAudiences.get(player.uid), users);
    if (audience === null) {
      continue;
    }
    if (DEBUG_BROADCAST_PLAYER_POSITION) {
      ctx.logger.verbose(
        `Broadcasting player '${player.uid}' position at tick '${server_tick}': ${printVector(event.position)}`,
      );
    }
    broadcaster.playerMoved(event, audience);
  }

  for (const player of Object.values(state.player_states ?? {})) {
    const event = playerStateEvent(state, player.uid, server_tick);
    if (!event) {
      continue;
    }
    // Everyone in range hears a change; otherwise only whoever has not
    // heard this state yet, having just come into range (or arrived)
    const changed: boolean = memory.stateChanged(player.uid, playerStateFingerprint(event));
    const audience = audienceFor(
      changed ? interest.playerAudiences.get(player.uid) : interest.playerNewAudiences.get(player.uid),
      users,
    );
    if (audience !== null) {
      broadcaster.playerStateUpdated(event, audience);
    }
  }
}
