"use client";

import { useEffect, useRef } from "react";
import {
  usePlayerMovementsStore,
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";

export default function useWatchPlayerMovement(
  uid: string,
  onNewMovementCallback: (e: PlayerMovementsStoreItem | null) => void,
) {
  // The subscription below only re-registers when the uid changes, so route
  // calls through a ref to always invoke the latest callback rather than a
  // stale closure from the render the subscription was created on.
  const callbackRef = useRef(onNewMovementCallback);
  callbackRef.current = onNewMovementCallback;

  useEffect(() => {
    let cancel: boolean = false;

    function onNewMovement(
      e: PlayerMovementsStoreItem | null | undefined,
    ): void {
      if (cancel) return;
      callbackRef.current(e ?? null);
      return;
    }

    const unsubscribeMovementListener: () => void =
      usePlayerMovementsStore.subscribe(
        (state) => state.player_positions[uid],
        onNewMovement,
        { fireImmediately: true },
      );
    return function unsubscribe(): void {
      cancel = true;
      unsubscribeMovementListener();
    };
  }, [uid]);
}
