"use client";

import type { FC, PropsWithChildren, ReactElement } from "react";
import useWillToLive from "@/game/hooks/useWillToLive";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import useHandleOnPlayerJoinServerEvent from "@/game/hooks/useHandleOnPlayerJoinServerEvent";
import useHandleOnPlayerMovedEvent from "@/game/hooks/useHandlePlayerMovedEvent";
import useHandlePlayerLeftEvent from "@/game/hooks/useHandlePlayerLeftEvent";
import useHandleWorldPlayerListEvent from "@/game/hooks/useHandleWorldPlayerListEvent";
import useHandleWorldDeletedEvent from "@/game/hooks/useHandleWorldDeletedEvent";
import useHandleWorldSwappedEvent from "@/game/hooks/useHandleWorldSwappedEvent";
import useHandleWorldJoinedEvent from "@/game/hooks/useHandleWorldJoinedEvent";
import useExposeGameDebugHandle from "@/game/hooks/useExposeGameDebugHandle";
import TimeSyncProvider from "@/providers/TimeSyncProvider";
import useHandlePlayerSpawnEvents from "@/game/hooks/useHandlePlayerSpawnEvents";
import useHandlePlayerStateUpdatedEvent from "@/game/hooks/useHandlePlayerStateUpdatedEvent";
import useSyncLocalPlayerSpeedStat from "@/game/hooks/useSyncLocalPlayerSpeedStat";
import useSyncLocalPlayerFrictionMultiplier from "@/game/hooks/useSyncLocalPlayerFrictionMultiplier";
import useSyncLocalPlayerMovementEffects from "@/game/hooks/useSyncLocalPlayerMovementEffects";
import useSyncLocalPlayerMovementMode from "@/game/hooks/useSyncLocalPlayerMovementMode";
import useSyncLocalPlayerCollisionBody from "@/game/hooks/useSyncLocalPlayerCollisionBody";
import useHandleCombatEvents from "@/game/hooks/useHandleCombatEvents";
import useHandleEntitiesOutOfRangeEvent from "@/game/hooks/useHandleEntitiesOutOfRangeEvent";
import useHandleSpellEffectEvents from "@/game/hooks/useHandleSpellEffectEvents";
import useHandleBlockUpdateEvents from "@/game/hooks/useHandleBlockUpdateEvents";
import useHandleMapEditedEvent from "@/game/hooks/useHandleMapEditedEvent";
import useHandleBlockBreakingEvents from "@/game/hooks/useHandleBlockBreakingEvents";
import useHandleInventoryEvents from "@/game/hooks/useHandleInventoryEvents";
import useHandleEquipmentEvents from "@/game/hooks/useHandleEquipmentEvents";
import useHandleHeldItemEvents from "@/game/hooks/useHandleHeldItemEvents";
import useHandleSpawnPointEvents from "@/game/hooks/useHandleSpawnPointEvents";
import useHandleFishingEvents from "@/game/hooks/useHandleFishingEvents";
import useHandlePlayerEmotedEvent from "@/game/hooks/useHandlePlayerEmotedEvent";
import useSyncHeldItemSelection from "@/game/hooks/useSyncHeldItemSelection";
import useHandleSkillEvents from "@/game/hooks/useHandleSkillEvents";
import useHandleDungeonStatusEvent from "@/game/hooks/useHandleDungeonStatusEvent";
import useHandleTutorialStatusEvent from "@/game/hooks/useHandleTutorialStatusEvent";
import useHandleNpcEvents from "@/game/hooks/useHandleNpcEvents";
import useHandleQuestEvents from "@/game/hooks/useHandleQuestEvents";
import useGameAudioUnlock from "@/game/hooks/useGameAudioUnlock";
import useHeldItemSwapSound from "@/game/hooks/useHeldItemSwapSound";
import TerrainProvider from "@/providers/TerrainProvider";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { useOptionalControlledPlayer } from "@/game/hooks/useControlledPlayer";
import { canRenderGameLogic } from "@/lib/GameInitialLoadingState";

export interface GameLogicProviderProps extends PropsWithChildren {
  fallback: FC;
}

function GameLogicAfterControllerConnected({
  children,
}: GameLogicProviderProps): ReactElement {
  useWillToLive();
  // Registered in the same commit as the join useWillToLive sends, so the
  // server's worldJoined answer always finds it listening
  useHandleWorldJoinedEvent();
  useHandleOnPlayerJoinServerEvent();
  useHandleOnPlayerMovedEvent();
  useHandlePlayerLeftEvent();
  useHandleWorldPlayerListEvent();
  useHandleWorldDeletedEvent();
  useHandleWorldSwappedEvent();
  useExposeGameDebugHandle();
  useHandlePlayerSpawnEvents();
  useHandlePlayerStateUpdatedEvent();
  useSyncLocalPlayerSpeedStat();
  useSyncLocalPlayerFrictionMultiplier();
  useSyncLocalPlayerMovementEffects();
  useSyncLocalPlayerCollisionBody();
  useSyncLocalPlayerMovementMode();
  useHandleCombatEvents();
  useHandleEntitiesOutOfRangeEvent();
  useHandleSpellEffectEvents();
  useHandleBlockUpdateEvents();
  useHandleMapEditedEvent();
  useHandleBlockBreakingEvents();
  useHandleInventoryEvents();
  useHandleEquipmentEvents();
  // What everyone holds in their hand, and telling the world what we hold
  useHandleHeldItemEvents();
  useHandleSpawnPointEvents();
  useHandleFishingEvents();
  useSyncHeldItemSelection();
  // Everyone's emotes, played on their rigs and worded in the chat
  useHandlePlayerEmotedEvent();
  useHandleSkillEvents();
  useHandleDungeonStatusEvent();
  useHandleTutorialStatusEvent();
  useHandleNpcEvents();
  useHandleQuestEvents();
  useGameAudioUnlock();
  useHeldItemSwapSound();

  // The world this client actually joined (a world swap may have landed it
  // somewhere other than the default world); the server routes terrain
  // queries by the socket's world association, so the default is only a
  // pre-spawn placeholder for the query's world label.
  const worldId = useControlledPlayerWorldId() ?? DEFAULT_WORLD_ID;

  return (
    <TerrainProvider world_id={worldId}>
      <TimeSyncProvider>{children}</TimeSyncProvider>
    </TerrainProvider>
  );
}

function GameLogicProvider({
  children,
  fallback,
}: GameLogicProviderProps): ReactElement {
  const loading = useGameLoadingState();
  // Everything below may use the controlled player (useControlledPlayer), so
  // the loading screen stays up until it exists — not just until the flags
  // say so (see canRenderGameLogic)
  const hasControlledPlayer: boolean = useOptionalControlledPlayer() !== null;
  if (!canRenderGameLogic(loading, hasControlledPlayer)) {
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
