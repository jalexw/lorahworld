"use client";

import GameLoadingStateContext, { GameLoadingStateDispatchContext } from "@/contexts/GameLoadingStateContext";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { type Dispatch, type SetStateAction, useContext } from "react";

export function useGameLoadingState(): GameInitialLoadingState {
  const loadingState = useContext(GameLoadingStateContext)
  if (!loadingState) {
    throw new Error("useGameLoadingState does not appear to be within GameLoadingStateContext.Provider render tree!")
  }
  return loadingState;
}

export function useGameLoadingStateDispatch(): Dispatch<SetStateAction<GameInitialLoadingState>> {
  return useContext(GameLoadingStateDispatchContext)
}

export default useGameLoadingState;
