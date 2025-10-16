"use client";

import { useEffect } from "react";
import {
  usePlayerMovementsStore,
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";

export default function useWatchPlayerMovement(
  username: string,
  onNewMovementCallback: (e: PlayerMovementsStoreItem | null) => void,
) {
  useEffect(() => {
    let cancel: boolean = false;

    function onNewMovement(
      e: PlayerMovementsStoreItem | null | undefined,
    ): void {
      if (cancel) return;
      onNewMovementCallback(e ?? null);
      return;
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
  }, [username]);
}
