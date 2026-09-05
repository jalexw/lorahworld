"use client";

import { useEffect } from "react";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { getMovementSpeedMultiplier } from "@lorahworld/common/PlayerStats";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";

/**
 * Push the local player's Speed stat into the prediction physics engine as
 * the movement force multiplier the server simulates with. Safe to call
 * before the engine knows the player (a no-op) — the movement event handler
 * calls it again right after it adds them, since `addPlayer` starts every
 * player at the neutral multiplier.
 */
export function applyLocalPlayerSpeedStat(
  physicsEngine: IPhysicsEngine,
  uid: string,
): void {
  if (!physicsEngine.hasPlayer(uid)) {
    return;
  }
  const stats = usePlayerStatesStore.getState().player_states[uid]?.stats;
  physicsEngine.setPlayerMovementSpeedMultiplier(
    uid,
    stats ? getMovementSpeedMultiplier(stats) : 1,
  );
}

/**
 * Keeps the local player's predicted movement speed in step with their
 * Speed stat: whenever the server's per-tick state broadcast changes the
 * stat, the physics engine's multiplier follows, so prediction and the
 * server simulation stay in agreement and reconciliation never snaps.
 */
export default function useSyncLocalPlayerSpeedStat(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    applyLocalPlayerSpeedStat(physicsEngine, uid);
    return usePlayerStatesStore.subscribe(
      (state) => state.player_states[uid]?.stats.speed,
      () => applyLocalPlayerSpeedStat(physicsEngine, uid),
    );
  }, [physicsEngine, uid]);
}
