"use client";

import { useEffect } from "react";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { resolvePlayerMovementEffects } from "@lorahworld/common/StatusEffects";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";

/**
 * Push what the local player's status effects do to their movement (haste,
 * featherfall, water walking — see `@lorahworld/common/StatusEffects`)
 * into the prediction physics engine, so it predicts with exactly what the
 * server simulates. Safe to call before the engine knows the player (a
 * no-op) — the movement event handler calls it again right after it adds
 * them, since `addPlayer` starts every player with no effects.
 */
export function applyLocalPlayerMovementEffects(
  physicsEngine: IPhysicsEngine,
  uid: string,
): void {
  if (!physicsEngine.hasPlayer(uid)) {
    return;
  }
  const status_effects = usePlayerStatesStore.getState().player_states[uid]?.status_effects;
  physicsEngine.setPlayerMovementEffects(uid, resolvePlayerMovementEffects(status_effects));
}

/**
 * Keeps the local player's predicted movement effects in step with the
 * status effects the server broadcasts in their per-tick state, so a haste
 * or a water walk is predicted from the tick it lands (and stops being
 * predicted the tick it wears off) and reconciliation never snaps.
 */
export default function useSyncLocalPlayerMovementEffects(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    applyLocalPlayerMovementEffects(physicsEngine, uid);
    return usePlayerStatesStore.subscribe(
      (state) => state.player_states[uid]?.status_effects,
      () => applyLocalPlayerMovementEffects(physicsEngine, uid),
    );
  }, [physicsEngine, uid]);
}
