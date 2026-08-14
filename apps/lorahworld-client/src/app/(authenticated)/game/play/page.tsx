"use client";

import { type PropsWithChildren, Suspense, useMemo, type ReactElement } from "react";
import dynamic from "next/dynamic";
import GameLoadingPage from "./game-loading-page";
import {
  isGameReady,
} from "@/lib/GameInitialLoadingState";
import GameControlledPlayerManager from "./game-controlled-player-manager";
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
import useGameLoadingState from "@/hooks/useGameLoadingState";
import useCloseGameMenuOnLoadGame from "@/game/hooks/useCloseGameMenuOnLoadGame";
import useWorldRejoinStore from "@/stores/useWorldRejoinStore";
import { CancelLoadingGameHrefContext } from "./CancelLoadingGameHrefContext";

const Game = dynamic(() => import("@/game").then((mod) => mod.default), {
  ssr: false,
  loading: () => <GameLoadingPage />,
});

function GameReadyGate(
  { children }: PropsWithChildren
): ReactElement {
  const loadingState = useGameLoadingState();

  const ready: boolean = useMemo(() => {
    return isGameReady(loadingState);
  }, [loadingState]);

  if (!ready) {
    return (
      <GameLoadingPage />
    )
  }

  return <>{children}</>;
}

export default function GamePage(): ReactElement {
  // The game menu store outlives this page, so a menu left open when the
  // player exited to the lobby has to be closed again on every join.
  useCloseGameMenuOnLoadGame();

  // Keying the provider subtree on the rejoin generation lets the world
  // rejoin flow (useHandleWorldDeletedEvent) remount the whole game in place:
  // the unmount runs the normal leave cleanup and the fresh mount joins the
  // world from scratch, without ever leaving /game/play.
  const rejoinGeneration: number = useWorldRejoinStore(
    (store) => store.rejoin_generation,
  );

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
    <CancelLoadingGameHrefContext value="/game/lobby">
      <Suspense fallback={<GameLoadingPage />} key={rejoinGeneration}>
        <PlayableCharacterBaseModelProvider>
          <GameControlledCharacterAppearanceProvider
            fallback={GameLoadingPage}
          >
            <PhysicsEngineProvider physicsEnginePromise={physicsEngine}>
              <AllCharacterAnimationsProvider
                allAnimationsPromise={allAnimations}
              >
                <GameControlledPlayerManager>
                  <GameLogicProvider fallback={() => <GameLoadingPage />}>
                    <GameReadyGate>
                      <Game />
                    </GameReadyGate>
                  </GameLogicProvider>
                </GameControlledPlayerManager>
              </AllCharacterAnimationsProvider>
            </PhysicsEngineProvider>
          </GameControlledCharacterAppearanceProvider>
        </PlayableCharacterBaseModelProvider>
      </Suspense>
    </CancelLoadingGameHrefContext>
  );
}
