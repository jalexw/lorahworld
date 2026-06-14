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

function getMovementData(uid: string): PlayerMovementsStoreItem | null {
  const store = usePlayerMovementsStore.getState();
  if (
    store.player_positions &&
    uid in store.player_positions &&
    store.player_positions[uid]
  ) {
    return store.player_positions[uid];
  }
  return null;
}

export default function useCharacterMovementReference(uid: string) {
  const ref = useRef<PlayerMovementsStoreItem | null>(
    getMovementData(uid),
  );

  useWatchPlayerMovement(
    uid,
    (e: PlayerMovementsStoreItem | null): void => {
      ref.current = e;
    },
  );

  return ref;
}
