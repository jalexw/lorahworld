"use client";
// usePlayerAlive.ts
//
// Whether a player is dead or alive, read off the per-tick playerStateUpdated
// broadcasts. There is no dedicated "player died" event: the server keeps
// broadcasting a dead player's state (health 0) every tick until their
// scheduled respawn lands, when the same broadcast reports full health again.

import usePlayerStatesStore from "@/stores/usePlayerStatesStore";

/**
 * True while the server reports this player at zero health — dead and
 * waiting to respawn. False before any state broadcast has arrived for them
 * (not yet spawned is not dead) and once they are back at positive health.
 *
 * Selects a boolean, so per-tick health broadcasts only re-render the caller
 * on the death and respawn transitions themselves.
 */
export function usePlayerIsDead(uid: string): boolean {
  return usePlayerStatesStore((store) => {
    const playerState = store.player_states[uid];
    return playerState !== undefined && playerState.health <= 0;
  });
}

/** True while the server reports this player at positive health. */
export function usePlayerAlive(uid: string): boolean {
  return usePlayerStatesStore((store) => {
    const playerState = store.player_states[uid];
    return playerState !== undefined && playerState.health > 0;
  });
}

export default usePlayerAlive;
