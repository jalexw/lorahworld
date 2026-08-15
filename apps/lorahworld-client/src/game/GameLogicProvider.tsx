"use client";

import type { FC, PropsWithChildren, ReactElement } from "react";
import useWillToLive from "@/game/hooks/useWillToLive";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import useHandleOnPlayerJoinServerEvent from "@/game/hooks/useHandleOnPlayerJoinServerEvent";
import useHandleOnPlayerMovedEvent from "@/game/hooks/useHandlePlayerMovedEvent";
import useHandlePlayerLeftEvent from "@/game/hooks/useHandlePlayerLeftEvent";
import useHandleWorldPlayerListEvent from "@/game/hooks/useHandleWorldPlayerListEvent";
import useHandleWorldDeletedEvent from "@/game/hooks/useHandleWorldDeletedEvent";
import useExposeGameDebugHandle from "@/game/hooks/useExposeGameDebugHandle";
import TimeSyncProvider from "@/providers/TimeSyncProvider";
import useHandlePlayerSpawnEvents from "@/game/hooks/useHandlePlayerSpawnEvents";
import useHandlePlayerStateUpdatedEvent from "@/game/hooks/useHandlePlayerStateUpdatedEvent";
import useHandleChatMessageEvent from "@/game/hooks/useHandleChatMessageEvent";
import useHandleCombatEvents from "@/game/hooks/useHandleCombatEvents";
import useHandleBlockUpdateEvents from "@/game/hooks/useHandleBlockUpdateEvents";
import useGameAudioUnlock from "@/game/hooks/useGameAudioUnlock";
import TerrainProvider from "@/providers/TerrainProvider";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";

export interface GameLogicProviderProps extends PropsWithChildren {
  fallback: FC;
}

function GameLogicAfterControllerConnected({
  children,
}: GameLogicProviderProps): ReactElement {
  useWillToLive();
  useHandleOnPlayerJoinServerEvent();
  useHandleOnPlayerMovedEvent();
  useHandlePlayerLeftEvent();
  useHandleWorldPlayerListEvent();
  useHandleWorldDeletedEvent();
  useExposeGameDebugHandle();
  useHandlePlayerSpawnEvents();
  useHandlePlayerStateUpdatedEvent();
  useHandleChatMessageEvent();
  useHandleCombatEvents();
  useHandleBlockUpdateEvents();
  useGameAudioUnlock();

  return (
    <TerrainProvider world_id={DEFAULT_WORLD_ID}>
      <TimeSyncProvider>{children}</TimeSyncProvider>
    </TerrainProvider>
  );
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
