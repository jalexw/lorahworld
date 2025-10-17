"use client";

import type { FC, PropsWithChildren, ReactElement } from "react";
import useWillToLive from "@/game/hooks/useWillToLive";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import useHandleOnPlayerJoinEvent from "@/game/hooks/useHandleOnPlayerJoinEvent";
import useHandleOnPlayerMovedEvent from "@/game/hooks/useHandlePlayerMovedEvent";
import useHandlePlayerLeftEvent from "@/game/hooks/useHandlePlayerLeftEvent";
import TimeSyncProvider from "@/providers/TimeSyncProvider";
import useHandlePlayerSpawnEvents from "@/game/hooks/useHandlePlayerSpawnEvents";
import useHandlePlayerStateUpdatedEvent from "@/game/hooks/useHandlePlayerStateUpdatedEvent";
import useHandleTerrainLoadedEvent from "@/game/hooks/useHandleTerrainLoadedEvent";

export interface GameLogicProviderProps extends PropsWithChildren {
  fallback: FC;
}

function GameLogicAfterControllerConnected({
  children,
}: GameLogicProviderProps): ReactElement {
  useWillToLive();
  useHandleOnPlayerJoinEvent();
  useHandleOnPlayerMovedEvent();
  useHandlePlayerLeftEvent();
  useHandlePlayerSpawnEvents();
  useHandlePlayerStateUpdatedEvent();
  useHandleTerrainLoadedEvent();

  return <TimeSyncProvider>{children}</TimeSyncProvider>;
}

function GameLogicProvider({
  children,
  fallback,
}: GameLogicProviderProps): ReactElement {
  const loading = useGameLoadingState();
  if (!loading.connection || !loading.characterController) {
    const FallbackComponent = fallback;
    return <FallbackComponent />;
  }

  return (
    <GameLogicAfterControllerConnected fallback={fallback}>
      {children}
    </GameLogicAfterControllerConnected>
  );
}

export { GameLogicProvider, GameLogicProvider as default };
