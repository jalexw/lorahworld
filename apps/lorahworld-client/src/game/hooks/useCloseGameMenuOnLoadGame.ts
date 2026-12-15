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
//
// It follows every loading flag, so it re-renders whatever calls it as each
// one flips — `worldView` last, as the loading screen lifts and the arrival
// into the world begins. Mount it as `<CloseGameMenuOnLoadGame />`, a leaf,
// never in a component above the game: the play view calling it re-rendered
// the whole game, scene and HUD, in the arrival's first frames.

import { useEffect, useMemo } from "react";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import { isGameReady } from "@/lib/GameInitialLoadingState";

export default function useCloseGameMenuOnLoadGame(): void {
  const loading = useGameLoadingState();
  const ready: boolean = useMemo(() => isGameReady(loading), [loading]);
  const closeMenu = useGameMenuOpenStore((store) => store.closeMenu);

  useEffect(() => {
    if (!ready) {
      closeMenu();
    }
  }, [ready, closeMenu]);
}

/** The hook as a leaf that renders nothing, so following the flags re-renders only itself. */
export function CloseGameMenuOnLoadGame(): null {
  useCloseGameMenuOnLoadGame();
  return null;
}
