"use client";

import {
  GameLoadingStateContext,
  GameLoadingStateDispatchContext,
  GameLoadingStateRefContext,
} from "@/contexts/GameLoadingStateContext";
import { DefaultInitialGameLoadingState, type GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { useLayoutEffect, useRef, useState, type PropsWithChildren, type ReactElement } from "react";

export default function GameLoadingStateProvider({ children }: PropsWithChildren): ReactElement {
  const [loadingState, setLoadingState] = useState<GameInitialLoadingState>(
    DefaultInitialGameLoadingState,
  );
  // For reads that must not re-render (`useGameLoadingStateRef`), kept up to
  // date before the frame loop or any passive effect runs again
  const loadingStateRef = useRef<GameInitialLoadingState>(loadingState);
  useLayoutEffect(() => {
    loadingStateRef.current = loadingState;
  }, [loadingState]);

  return (
    <GameLoadingStateDispatchContext.Provider value={setLoadingState}>
      <GameLoadingStateRefContext.Provider value={loadingStateRef}>
        <GameLoadingStateContext.Provider value={loadingState}>
          {children}
        </GameLoadingStateContext.Provider>
      </GameLoadingStateRefContext.Provider>
    </GameLoadingStateDispatchContext.Provider>
  );
}
