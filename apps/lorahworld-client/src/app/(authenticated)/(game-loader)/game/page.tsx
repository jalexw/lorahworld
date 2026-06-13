"use client";

import { Suspense, useMemo, useState, type ReactElement } from "react";
import dynamic from "next/dynamic";
import GameLoadingPage from "./game-loading-page";
import {
  DefaultInitialGameLoadingState,
  type GameInitialLoadingState,
  isGameReady,
} from "@/lib/GameInitialLoadingState";
import GameLoadingStateContext, {
  GameLoadingStateDispatchContext,
} from "@/contexts/GameLoadingStateContext";
import GameConnectionSettingsProvider from "./game-connection-settings-provider";
import GameConnectionManager from "./game-connection-manager";
import GameControlledPlayerManager from "./game-controlled-player-manager";
import GameAssetsLoadManager from "./game-assets-load-manager";
import {
  type CharacterAnimationClipId,
  type CharacterAnimationClipsStore,
  loadAllCharacterAnimationClips,
} from "@/game/character";
import AllCharacterAnimationsProvider from "./AllCharacterAnimationsProvider";
import { GameLogicProvider } from "@/game";
import GameControlledCharacterAppearanceProvider from "@/providers/GameControlledCharacterAppearanceProvider";
import PlayableCharacterBaseModelProvider from "@/providers/PlayableCharacterBaseModelProvider";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { PhysicsEngineProvider } from "@/game/physics";

const Game = dynamic(() => import("@/game").then((mod) => mod.default), {
  ssr: false,
  loading: () => <GameLoadingPage />,
});

export default function GamePage(): ReactElement {
  const [loadingState, setLoadingState] = useState<GameInitialLoadingState>(
    DefaultInitialGameLoadingState,
  );

  const ready: boolean = useMemo(() => {
    return isGameReady(loadingState);
  }, [loadingState]);

  const allAnimations: Promise<
    CharacterAnimationClipsStore<CharacterAnimationClipId>
  > = useMemo(async () => {
    return await loadAllCharacterAnimationClips();
  }, []);

  const physicsEngine: Promise<IPhysicsEngine> = useMemo(async () => {
    const { PhysicsEngine } = await import("@lorahworld/common/physics");
    return new PhysicsEngine();
  }, []);

  return (
    <GameLoadingStateDispatchContext.Provider value={setLoadingState}>
      <GameLoadingStateContext.Provider value={loadingState}>
        <Suspense fallback={<GameLoadingPage />}>
          <GameConnectionSettingsProvider>
            <PlayableCharacterBaseModelProvider>
              <GameControlledCharacterAppearanceProvider
                fallback={GameLoadingPage}
              >
                <PhysicsEngineProvider physicsEnginePromise={physicsEngine}>
                  <AllCharacterAnimationsProvider
                    allAnimationsPromise={allAnimations}
                  >
                    <GameConnectionManager>
                      <GameControlledPlayerManager>
                        <GameLogicProvider fallback={() => <GameLoadingPage />}>
                          {ready ? <Game /> : <GameLoadingPage />}
                        </GameLogicProvider>
                      </GameControlledPlayerManager>
                    </GameConnectionManager>
                  </AllCharacterAnimationsProvider>
                </PhysicsEngineProvider>
              </GameControlledCharacterAppearanceProvider>
            </PlayableCharacterBaseModelProvider>
          </GameConnectionSettingsProvider>
          <GameAssetsLoadManager />
        </Suspense>
      </GameLoadingStateContext.Provider>
    </GameLoadingStateDispatchContext.Provider>
  );
}
