"use client";

import { useEffect } from "react";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { getPlayerCollisionBody } from "@lorahworld/common/player";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";

/**
 * Push the local player's collision body — as tall as their character
 * stands — into the prediction physics engine, so it predicts with the body
 * the server simulates them as (a tall character bumps a low ceiling on both
 * sides alike). Safe to call before the engine knows the player (a no-op) —
 * the movement event handler calls it again right after it adds them, since
 * `addPlayer` starts every player as the default character.
 */
export function applyLocalPlayerCollisionBody(
  physicsEngine: IPhysicsEngine,
  uid: string,
): void {
  if (!physicsEngine.hasPlayer(uid)) {
    return;
  }
  const appearance = usePlayerAppearancesStore.getState().appearances[uid];
  physicsEngine.setPlayerCollisionBody(uid, getPlayerCollisionBody(appearance));
}

/**
 * Keeps the local player's predicted collision body in step with their
 * character's appearance as the server announces it.
 */
export default function useSyncLocalPlayerCollisionBody(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    applyLocalPlayerCollisionBody(physicsEngine, uid);
    let appearance = usePlayerAppearancesStore.getState().appearances[uid];
    return usePlayerAppearancesStore.subscribe((state): void => {
      const next = state.appearances[uid];
      if (next !== appearance) {
        appearance = next;
        applyLocalPlayerCollisionBody(physicsEngine, uid);
      }
    });
  }, [physicsEngine, uid]);
}
