"use client";
//
// useCharacterMovementReference.ts
// Returns a ref that is updated with the latest movement state for a given player
//

import { useRef } from "react";
import usePlayerMovementsStore, {
  PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import useWatchPlayerMovement from "./useWatchPlayerMovement";

function getMovementData(username: string): PlayerMovementsStoreItem | null {
  const store = usePlayerMovementsStore.getState();
  if (
    store.player_positions &&
    username in store.player_positions &&
    store.player_positions[username]
  ) {
    return store.player_positions[username];
  }
  return null;
}

export default function useCharacterMovementReference(username: string) {
  const ref = useRef<PlayerMovementsStoreItem | null>(
    getMovementData(username),
  );

  useWatchPlayerMovement(
    username,
    (e: PlayerMovementsStoreItem | null): void => {
      ref.current = e;
    },
  );

  return ref;
}
