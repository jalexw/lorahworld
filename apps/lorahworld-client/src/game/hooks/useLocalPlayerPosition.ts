"use client";

import usePlayerMovementsStore, {
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";

export default function useLocalPlayerPosition(): PlayerMovementsStoreItem | null {
  const myUid = useActiveUserUid();
  // Only the local player's entry: other players' broadcasts leave it as is.
  return usePlayerMovementsStore(
    (store) => store.player_positions[myUid] ?? null,
  );
}
