"use client";

import GameLoadingStateContext, {
  GameLoadingStateDispatchContext,
  GameLoadingStateRefContext,
} from "@/contexts/GameLoadingStateContext";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { type Dispatch, type RefObject, type SetStateAction, useContext } from "react";

/**
 * The loading flags. The component re-renders whenever any flag changes —
 * `worldView` included, which flips as the loading screen lifts and the
 * arrival into the world begins — so a component with a large subtree (the
 * scene, the play view) must not call it: read the flags in frame callbacks
 * and handlers with `useGameLoadingStateRef`, or subscribe from a leaf.
 */
export function useGameLoadingState(): GameInitialLoadingState {
  const loadingState = useContext(GameLoadingStateContext)
  if (!loadingState) {
    throw new Error("useGameLoadingState does not appear to be within GameLoadingStateContext.Provider render tree!")
  }
  return loadingState;
}

/**
 * The loading flags behind a stable ref, read at the moment they are needed
 * (`ref.current` in a frame callback, an input handler, an effect): never
 * re-renders. Not for render output — it can lag a render behind.
 */
export function useGameLoadingStateRef(): RefObject<GameInitialLoadingState> {
  const loadingStateRef = useContext(GameLoadingStateRefContext);
  if (!loadingStateRef) {
    throw new Error("useGameLoadingStateRef does not appear to be within GameLoadingStateContext.Provider render tree!")
  }
  return loadingStateRef;
}

export function useGameLoadingStateDispatch(): Dispatch<SetStateAction<GameInitialLoadingState>> {
  return useContext(GameLoadingStateDispatchContext)
}

export default useGameLoadingState;
