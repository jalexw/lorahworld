"use client";

import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerSpawnDetailsStore from "@/game/stores/usePlayerSpawnDetailsStore";
import useJoinedWorldStore from "@/game/stores/useJoinedWorldStore";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

/**
 * The id of the world the controlled player is (or is about to be) in: the
 * world the server announced the join into (`worldJoined`), else the one the
 * player's spawn details name; null before either has arrived.
 */
export default function useControlledPlayerWorldId(): WorldId | null {
  const uid: string = useActiveUserUid();
  const joinedWorld: WorldId | null = useJoinedWorldStore(
    (state) => state.world,
  );
  const spawnWorld: WorldId | null = usePlayerSpawnDetailsStore(
    (state) => state.player_spawn_details[uid]?.world ?? null,
  );
  return joinedWorld ?? spawnWorld;
}
