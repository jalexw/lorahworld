"use client";

import usePlayerMovementsStore, {
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";

export default function useLocalPlayerPosition(): PlayerMovementsStoreItem | null {
  const { player_positions } = usePlayerMovementsStore();
  const myUid = useActiveUserUid();
  if (!player_positions || !(myUid in player_positions)) {
    return null;
  }
  return player_positions[myUid] ?? null;
}
