"use client";

import { GameLoadingStateContext, GameLoadingStateDispatchContext } from "@/contexts/GameLoadingStateContext";
import { DefaultInitialGameLoadingState, type GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { useState, type PropsWithChildren, type ReactElement } from "react";

export default function GameLoadingStateProvider({ children }: PropsWithChildren): ReactElement {
  const [loadingState, setLoadingState] = useState<GameInitialLoadingState>(
    DefaultInitialGameLoadingState,
  );

  return (
    <GameLoadingStateDispatchContext.Provider value={setLoadingState}>
      <GameLoadingStateContext.Provider value={loadingState}>
        {children}
      </GameLoadingStateContext.Provider>
    </GameLoadingStateDispatchContext.Provider>
  );
}
