"use client";

import { FC, PropsWithChildren, ReactElement } from "react";
import useWillToLive from "@/game/hooks/useWillToLive";
import useGameLoadingState from "@/hooks/useGameLoadingState";


export interface GameLogicProviderProps extends PropsWithChildren {
  fallback: FC
}

function GameLogicAfterControllerConnected({ children }: GameLogicProviderProps): ReactElement {
  useWillToLive();
  
  return (
    <> { children }</>
  )
}

function GameLogicProvider({ children, fallback }: GameLogicProviderProps): ReactElement {
  const loading = useGameLoadingState();
  if (!loading.connection || !loading.characterController) {
    const FallbackComponent = fallback;
    return <FallbackComponent />
  }

  return (
    <GameLogicAfterControllerConnected fallback={fallback}>
      { children }
    </GameLogicAfterControllerConnected>
  )  
}

export { GameLogicProvider, GameLogicProvider as default };