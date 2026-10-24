"use client";

import { useCallback, useState, type PropsWithChildren, type ReactElement } from "react";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import { isWorldLoaded, type GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import GameLoadingPage from "./game-loading-page";

/**
 * Mounts the game once the world has loaded, under the loading screen, and
 * lifts the loading screen only once the game view has drawn the world (the
 * `worldView` flag, set from inside the canvas by `game/world-view/`):
 * mounting the view is not drawing it, and cutting straight to it showed the
 * voxel blocks a moment before the terrain under them. The loading screen
 * then fades out over the world rather than cutting to it. It keeps its
 * place in the tree throughout, so the game mounting beside it does not
 * restart it.
 */
export default function GameReadyGate({ children }: PropsWithChildren): ReactElement {
  const loadingState: GameInitialLoadingState = useGameLoadingState();
  const loaded: boolean = isWorldLoaded(loadingState);
  const shown: boolean = loaded && loadingState.worldView;
  const [fadedOut, setFadedOut] = useState<boolean>(false);
  // The view going away again (its flags reset) brings the loading screen back
  if (fadedOut && !shown) {
    setFadedOut(false);
  }
  const onFadedOut = useCallback((): void => setFadedOut(true), []);

  return (
    <>
      {loaded ? children : null}
      {fadedOut ? null : <GameLoadingPage fadingOut={shown} onFadedOut={onFadedOut} />}
    </>
  );
}
