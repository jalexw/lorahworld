// player-state-event.ts

import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import { DEFAULT_PLAYER_FRICTION_MULTIPLIER } from "@lorahworld/common/physics";
import {
  getPlayerGameMode,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { DEFAULT_GAME_MODE_ID } from "@lorahworld/common/GameModes";

/**
 * A player's state for every client (`playerStateUpdated`): health, mana,
 * stats and friction always; the rest only while it means something — or
 * null for a player with no state.
 */
export function playerStateEvent(
  state: ILorahworldServerGameState,
  uid: string,
  server_tick: number,
): PlayerStateUpdatedEvent | null {
  const player_state = state.player_states[uid];
  if (!player_state) {
    return null;
  }
  const game_mode = getPlayerGameMode(state, uid);
  return {
    type: "playerStateUpdated",
    uid,
    server_tick,
    health: player_state.health,
    max_health: player_state.max_health,
    mana: player_state.mana,
    max_mana: player_state.max_mana,
    // Every joined player has a stat block; the default stands in for
    // the window between a leave being processed and the state pruned
    stats: state.player_stats[uid] ?? createDefaultPlayerStats(),
    // Neutral unless a spell/ability has scaled this player's friction
    friction_multiplier: player_state.friction_multiplier ?? DEFAULT_PLAYER_FRICTION_MULTIPLIER,
    // Only while food is still mending them, so the HUD can show it
    ...(player_state.health_regen && player_state.health_regen.remaining > 0
      ? { health_regen_remaining: player_state.health_regen.remaining }
      : {}),
    // Only while holding (or getting back) their breath, for the HUD
    ...(player_state.breath !== undefined ? { breath: player_state.breath } : {}),
    // Only while under a spell: the HUD shows them, prediction moves
    // with the movement ones
    ...(player_state.status_effects && player_state.status_effects.length > 0
      ? {
          status_effects: player_state.status_effects.map((effect) => ({
            effect_id: effect.effect_id,
            expires_tick: effect.expires_tick,
            ...(effect.magnitude !== undefined ? { magnitude: effect.magnitude } : {}),
          })),
        }
      : {}),
    // Only outside survival: every client hides an unseen player, and
    // their own predicts with the mode's movement
    ...(game_mode !== DEFAULT_GAME_MODE_ID ? { game_mode } : {}),
  };
}

/**
 * What a player state says, without the tick it was taken at: two
 * fingerprints match exactly when the state has nothing new to tell, so it
 * need not be sent again to anyone who has it.
 */
export function playerStateFingerprint(event: PlayerStateUpdatedEvent): string {
  const { server_tick: _server_tick, ...content } = event;
  return JSON.stringify(content);
}
