"use client";
// useCloseGameMenuOnLoadGame.ts
//
// Side effect that closes the game menu (if it was left open from exiting via it last time)

import { useEffect, useMemo } from "react";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useGameLoadingState from "@/hooks/useGameLoadingState";

export default function useCloseGameMenuOnLoadGame(): void {
  const loading = useGameLoadingState();
  const allReady: boolean = useMemo(
    () =>
      Object.values(loading satisfies Record<string, boolean>).every(
        (l) => !!l,
      ),
    [loading],
  );
  const { open, closeMenu } = useGameMenuOpenStore();

  useEffect(() => {
    if (open && !allReady) {
      closeMenu();
    }
  }, [open, closeMenu, allReady]);
}
