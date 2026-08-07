"use client";
// useCloseGameMenuOnLoadGame.ts
//
// The game menu's open state lives in a module-level store, and the loading
// state provider lives in the /game layout, so neither is reset by navigating
// from the game back to the lobby. A player who exits through the menu's
// "Leave Game" button therefore leaves the menu open, and the dialog would
// still be open the next time they join a world.
//
// Close the menu whenever the play page mounts (and again when it unmounts, so
// the store is clean for the next join), and keep it closed for as long as the
// game is still loading — the menu can only be opened from inside the game.

import { useEffect, useLayoutEffect, useMemo } from "react";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import { isGameReady } from "@/lib/GameInitialLoadingState";

// The play page is client-only, but the hook may be called from a component
// that is prerendered on the server, where layout effects are not available.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function useCloseGameMenuOnLoadGame(): void {
  const loading = useGameLoadingState();
  const ready: boolean = useMemo(() => isGameReady(loading), [loading]);
  const closeMenu = useGameMenuOpenStore((store) => store.closeMenu);

  // Runs before paint, so a menu carried over from the previous session never
  // renders open — even when the game is ready immediately (a rejoin reuses
  // the already-loaded connection, physics engine and terrain).
  useIsomorphicLayoutEffect(() => {
    closeMenu();
    return () => {
      closeMenu();
    };
  }, [closeMenu]);

  // Covers the menu being open when the game drops back into a loading state
  // mid-session (e.g. a reconnect unmounts and remounts the game view).
  useEffect(() => {
    if (!ready) {
      closeMenu();
    }
  }, [ready, closeMenu]);
}
