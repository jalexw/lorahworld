// player-movement-event.ts

import { snapshotPlayerStamina } from "@lorahworld/common/GameState";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import type { IBroadcastContext } from "./broadcast-context";

/**
 * Where a player is and how they move (`playerMoved`), as of the last
 * input the server acknowledged — or null for a player with no position.
 */
export function playerMovementEvent(
  ctx: Pick<IBroadcastContext, "state" | "world_id" | "server_tick" | "timestamp">,
  uid: string,
): PlayerMovementEvent | null {
  const movementData = uid ? ctx.state.player_positions[uid] : undefined;
  if (!movementData) {
    return null;
  }
  return {
    type: "playerMoved",
    position: movementData.position,
    velocity: movementData.velocity,
    world: ctx.world_id,
    uid,
    server_tick: ctx.server_tick,
    server_timestamp: ctx.timestamp,
    last_input_sequence: movementData.last_input_sequence ?? 0,
    crouching: movementData.crouching ?? false,
    swimming: movementData.swimming ?? false,
    sprinting: movementData.sprinting ?? false,
    // As of the acknowledged input, for the client to reconcile its
    // predicted stamina to (and for the HUD's stamina bar)
    ...snapshotPlayerStamina(ctx.state, uid),
  };
}
