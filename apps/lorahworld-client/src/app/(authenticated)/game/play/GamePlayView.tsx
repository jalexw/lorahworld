"use client";

import { Suspense, useMemo, type ReactElement } from "react";
import dynamic from "next/dynamic";
import GameLoadingPage from "./game-loading-page";
import GameReadyGate from "./game-ready-gate";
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
import { CloseGameMenuOnLoadGame } from "@/game/hooks/useCloseGameMenuOnLoadGame";
import useWorldRejoinStore from "@/stores/useWorldRejoinStore";

// Mounted under GameReadyGate's loading screen, which covers it while it loads
const Game = dynamic(() => import("@/game").then((mod) => mod.default), {
  ssr: false,
  loading: () => null,
});

/**
 * The running game, from its loading screen to the world: everything the
 * play page shows. It needs a game server connection, the active user's uid
 * and a selected character above it, and a `GameExitContext` saying where
 * leaving goes — so the online play page and the offline page both mount it.
 */
export default function GamePlayView(): ReactElement {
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

  // Nothing here may follow the loading flags: a re-render of this view
  // re-renders the whole game below it, and the last flag flips just as the
  // loading screen lifts and the arrival into the world plays
  return (
    <>
      {/* The game menu store outlives this page, so a menu left open when the
          player exited to the lobby has to be closed again on every join */}
      <CloseGameMenuOnLoadGame />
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
    </>
  );
}
