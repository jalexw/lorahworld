// apply-suicide.ts
//
// The discrete `suicide` input (the chat's /suicide): a living player kills
// their own character. Unlike damage from a swing or a spell it is never
// mitigated by Defense — the point is to die — so the player drops straight
// to zero health and `player_last_death` is recorded exactly as a killing
// blow would, which is what the next tick's respawn scheduling keys off.
// The hit is logged as `entityDamaged` with the player as both source and
// target (for the full health they had), so the client plays the same death
// feedback as for any other kill. Dead and unspawned players are ignored.

import type { SuicideRequest } from "@/SocketEvents/SuicideRequest";
import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import type { IApplyDamageOpts } from "./combat-simulation-opts";

export function resolveSuicide(
  opts: IApplyDamageOpts,
  request: SuicideRequest,
): void {
  const { state, log } = opts;
  if (request.type !== "suicide") {
    throw new TypeError(
      "Invalid request instance for suicide! type !== 'suicide'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for suicide!");
  }
  const uid: string = request.uid;
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const playerState = state.player_states[uid];
  const movementData = state.player_positions[uid];
  if (!playerState || !movementData) {
    return;
  }
  const amount: number = playerState.health;
  playerState.health = 0;
  state.player_last_death[uid] = state.server_tick;
  log({
    kind: "entityDamaged",
    target: { kind: "player", uid },
    source: { kind: "player", uid },
    amount,
    position: [
      movementData.position[0],
      movementData.position[1] +
        getPlayerHitboxCenterHeight(state.player_appearances[uid]),
      movementData.position[2],
    ],
  });
  opts.onPlayerKilled?.(uid);
}
