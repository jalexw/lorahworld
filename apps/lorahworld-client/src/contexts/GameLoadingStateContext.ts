"use client";

import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { createContext, type Dispatch, type SetStateAction } from "react";

export const GameLoadingStateContext = createContext<GameInitialLoadingState | null>(null);

export const GameLoadingStateDispatchContext = createContext<Dispatch<SetStateAction<GameInitialLoadingState>>>(() => {
  throw new Error("Not within GameLoadingStateDispatchContext!")
});


export default GameLoadingStateContext;
