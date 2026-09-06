"use client";

import { useEffect } from "react";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { DEFAULT_PLAYER_FRICTION_MULTIPLIER } from "@lorahworld/common/physics";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";

/**
 * Push the local player's friction multiplier (1 unless a spell or ability
 * has made them frictionless / icy / sticky) into the prediction physics
 * engine, so it predicts with exactly what the server simulates. Safe to call
 * before the engine knows the player (a no-op) — the movement event handler
 * calls it again right after it adds them, since `addPlayer` starts every
 * player at the neutral multiplier.
 */
export function applyLocalPlayerFrictionMultiplier(
  physicsEngine: IPhysicsEngine,
  uid: string,
): void {
  if (!physicsEngine.hasPlayer(uid)) {
    return;
  }
  const playerState = usePlayerStatesStore.getState().player_states[uid];
  physicsEngine.setPlayerFrictionMultiplier(
    uid,
    playerState?.friction_multiplier ?? DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  );
}

/**
 * Keeps the local player's predicted friction in step with the multiplier
 * the server broadcasts in their per-tick state (the world's own friction
 * arrives on `timeSync` and is applied by `TimeSyncProvider`), so prediction
 * and the server simulation stay in agreement and reconciliation never
 * snaps.
 */
export default function useSyncLocalPlayerFrictionMultiplier(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    applyLocalPlayerFrictionMultiplier(physicsEngine, uid);
    return usePlayerStatesStore.subscribe(
      (state) => state.player_states[uid]?.friction_multiplier,
      () => applyLocalPlayerFrictionMultiplier(physicsEngine, uid),
    );
  }, [physicsEngine, uid]);
}
