"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import {
  type PropsWithChildren,
  type ReactElement,
  useContext,
  useEffect,
  useRef,
} from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import useDebug from "@/hooks/useDebug";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { LoadingPage } from "@schemavaults/ui";

export default function GameServerConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const connectionSettings = useConnectionSettings();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null);
  const appearance: PlayerAppearanceDefinition | null = useContext(
    SavedCharacterAppearanceContext,
  );

  if (!appearance) {
    throw new Error(
      "Expected player appearance to be stored in context by this point in render pipeline",
    );
  }

  useEffect(() => {
    if (!gameServerConnectionRef.current) {

      gameServerConnectionRef.current = new GameServerConnection(
        connectionSettings
      );
      if (debug) {
        console.log(
          "[GameConnectionManager] Initialized connection: ",
          gameServerConnectionRef.current,
        );
      }

      setLoadingState((state: GameInitialLoadingState) => ({
        ...state,
        connection: true,
      }));
      return;
    }
  }, [
    connectionSettings,
    setLoadingState,
  ]);

  if (!loading.connection) {
    return (
      <LoadingPage
        message={`Initializing connection to game server '${connectionSettings.game_server_url}'...`}
      />
    )
  }

  return (
    <GameServerConnectionContext.Provider value={gameServerConnectionRef}>
      {children}
    </GameServerConnectionContext.Provider>
  );
}
