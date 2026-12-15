"use client";

import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { createContext, type Dispatch, type RefObject, type SetStateAction } from "react";

export const GameLoadingStateContext = createContext<GameInitialLoadingState | null>(null);

export const GameLoadingStateDispatchContext = createContext<Dispatch<SetStateAction<GameInitialLoadingState>>>(() => {
  throw new Error("Not within GameLoadingStateDispatchContext!")
});

/**
 * The same loading state behind a ref that never changes, for code that only
 * reads it at the moment it runs (a frame callback, an input handler): it
 * does not re-render when a flag flips. Reading `GameLoadingStateContext`
 * re-renders on every flag — `worldView` among them, set as the loading
 * screen lifts off the world, the very frames the arrival plays in.
 */
export const GameLoadingStateRefContext = createContext<RefObject<GameInitialLoadingState> | null>(null);


export default GameLoadingStateContext;
