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
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import useDebug from "@/hooks/useDebug";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import GameLoadingPage from "./game-loading-page";

export default function GameConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { username, game_server_url } = useConnectionSettings();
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
      const joinOptions: JoinGameRequest = {
        game_server_url,
        username,
        appearance,
        type: "join",
      };

      gameServerConnectionRef.current = new GameServerConnection(joinOptions);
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
    game_server_url,
    username,
    appearance,
    setLoadingState,
    loading.appearance,
  ]);

  if (!loading.connection) {
    return <GameLoadingPage />;
  }

  return (
    <GameServerConnectionContext.Provider value={gameServerConnectionRef}>
      {children}
    </GameServerConnectionContext.Provider>
  );
}
