"use client";

import usePlayerMovementsStore, {
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import useUsername from "@/game/hooks/useUsername";

export default function useLocalPlayerPosition(): PlayerMovementsStoreItem | null {
  const { player_positions } = usePlayerMovementsStore();
  const username = useUsername();
  if (!player_positions || !(username in player_positions)) {
    return null;
  }
  return player_positions[username] ?? null;
}
