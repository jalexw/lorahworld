"use client";

import { Suspense, useMemo, useState, type ReactElement } from "react";
import dynamic from "next/dynamic";
import GameLoadingPage from "./game-loading-page";
import {
  GameInitialLoadingState,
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
  CharacterAnimationClipId,
  CharacterAnimationClipsStore,
  loadAllCharacterAnimationClips,
} from "@/game/character";
import AllCharacterAnimationsProvider from "./AllCharacterAnimationsProvider";
import { GameLogicProvider } from "@/game";
import GameControlledCharacterAppearanceProvider from "@/providers/GameControlledCharacterAppearanceProvider";

const Game = dynamic(() => import("@/game").then((mod) => mod.default), {
  ssr: false,
  loading: () => <GameLoadingPage />,
});

export default function GamePage(): ReactElement {
  const [loadingState, setLoadingState] = useState<GameInitialLoadingState>({
    connectionSettings: false,
    connection: false,
    join: false,
    appearance: false,
    characterAnimations: false,
    spawn: false,
    characterController: false,
    timeSync: false,
  });

  const ready: boolean = useMemo(() => {
    return isGameReady(loadingState);
  }, [loadingState]);

  const allAnimations: Promise<
    CharacterAnimationClipsStore<CharacterAnimationClipId>
  > = useMemo(async () => {
    return await loadAllCharacterAnimationClips();
  }, []);

  return (
    <GameLoadingStateDispatchContext.Provider value={setLoadingState}>
      <GameLoadingStateContext.Provider value={loadingState}>
        <Suspense fallback={<GameLoadingPage />}>
          <GameConnectionSettingsProvider>
            <GameControlledCharacterAppearanceProvider
              fallback={GameLoadingPage}
            >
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
            </GameControlledCharacterAppearanceProvider>
          </GameConnectionSettingsProvider>
          <GameAssetsLoadManager />
        </Suspense>
      </GameLoadingStateContext.Provider>
    </GameLoadingStateDispatchContext.Provider>
  );
}
