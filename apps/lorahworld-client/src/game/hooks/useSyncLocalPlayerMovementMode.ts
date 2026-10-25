"use client";

import { useEffect } from "react";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { readPlayerGameMode } from "./usePlayerGameMode";

/**
 * Push how the local player's game mode moves them — walking, or a
 * spectator's no-clip flight — into the prediction physics engine, so it
 * predicts with the movement the server steps them with. Safe to call
 * before the engine knows the player (a no-op) — the movement event handler
 * calls it again right after it adds them, since `addPlayer` starts every
 * player walking.
 */
export function applyLocalPlayerMovementMode(
  physicsEngine: IPhysicsEngine,
  uid: string,
): void {
  if (!physicsEngine.hasPlayer(uid)) {
    return;
  }
  physicsEngine.setPlayerMovementMode(uid, readPlayerGameMode(uid).movement);
}

/**
 * Keeps the local player's predicted movement mode in step with the game
 * mode the server broadcasts in their per-tick state, so switching to
 * spectator lifts them into flight from the tick it lands.
 */
export default function useSyncLocalPlayerMovementMode(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    applyLocalPlayerMovementMode(physicsEngine, uid);
    return usePlayerStatesStore.subscribe(
      (state) => state.player_states[uid]?.game_mode,
      () => applyLocalPlayerMovementMode(physicsEngine, uid),
    );
  }, [physicsEngine, uid]);
}
