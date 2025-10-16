"use client";
//
// useCharacterMovementReference.ts
// Returns a ref that is updated with the latest movement state for a given player
//

import { useEffect, useRef } from "react";
import usePlayerMovementsStore, {
  PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import useDebug from "@/hooks/useDebug";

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

const VERBOSE_DEBUG: boolean = false;

export default function useCharacterMovementReference(username: string) {
  const debug: boolean = useDebug();
  const ref = useRef<PlayerMovementsStoreItem | null>(
    getMovementData(username),
  );

  useEffect(() => {
    let cancel: boolean = false;

    function onNewMovement(
      e: PlayerMovementsStoreItem | null | undefined,
    ): void {
      if (cancel) return;
      if (VERBOSE_DEBUG) {
        console.log("Updating player movement data: ", e);
      }
      ref.current = e ?? null;
    }

    if (debug) {
      console.log(
        `[useCharacterMovementReference] Setting up observer on position of player '${username}'`,
      );
    }

    const unsubscribeMovementListener: () => void =
      usePlayerMovementsStore.subscribe(
        (state) => state.player_positions[username],
        onNewMovement,
        { fireImmediately: true },
      );
    return function unsubscribe(): void {
      cancel = true;
      unsubscribeMovementListener();
    };
  }, [username, debug]);

  return ref;
}
