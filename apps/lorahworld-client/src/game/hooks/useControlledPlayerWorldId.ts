"use client";

import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerSpawnDetailsStore from "@/game/stores/usePlayerSpawnDetailsStore";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

/**
 * The id of the world the controlled player is (or is about to be) in, from
 * the player's spawn details; null until the server has scheduled or executed
 * the player's first spawn.
 */
export default function useControlledPlayerWorldId(): WorldId | null {
  const uid: string = useActiveUserUid();
  return usePlayerSpawnDetailsStore(
    (state) => state.player_spawn_details[uid]?.world ?? null,
  );
}
