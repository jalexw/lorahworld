"use client";
// usePlayerAlive.ts
//
// Whether a player is dead or alive, read off the per-tick playerStateUpdated
// broadcasts. There is no dedicated "player died" event: the server keeps
// broadcasting a dead player's state (health 0) every tick until their
// scheduled respawn lands, when the same broadcast reports full health again.

import usePlayerStatesStore, {
  type PlayerStatesStoreItem,
} from "@/stores/usePlayerStatesStore";

/**
 * Whether a state broadcast reports its player dead. undefined (no broadcast
 * for them yet) is not yet spawned, not dead.
 */
function isDeadState(playerState: PlayerStatesStoreItem | undefined): boolean {
  return playerState !== undefined && playerState.health <= 0;
}

/**
 * Non-reactive {@link usePlayerIsDead} for event handlers and frame loops:
 * reads the latest broadcast at call time without subscribing.
 */
export function isPlayerDead(uid: string): boolean {
  return isDeadState(usePlayerStatesStore.getState().player_states[uid]);
}

/**
 * True while the server reports this player at zero health — dead and
 * waiting to respawn. False before any state broadcast has arrived for them
 * (not yet spawned is not dead) and once they are back at positive health.
 *
 * Selects a boolean, so per-tick health broadcasts only re-render the caller
 * on the death and respawn transitions themselves.
 */
export function usePlayerIsDead(uid: string): boolean {
  return usePlayerStatesStore((store) => isDeadState(store.player_states[uid]));
}

/** True while the server reports this player at positive health. */
export function usePlayerAlive(uid: string): boolean {
  return usePlayerStatesStore((store) => {
    const playerState = store.player_states[uid];
    return playerState !== undefined && playerState.health > 0;
  });
}

export default usePlayerAlive;
