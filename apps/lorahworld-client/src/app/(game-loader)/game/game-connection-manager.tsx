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

export default function GameConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  const { username, game_server_url } = useConnectionSettings();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null);
  const appearance: PlayerAppearanceDefinition | null = useContext(
    SavedCharacterAppearanceContext,
  );

  useEffect(() => {
    if (!appearance || !loading.appearance) {
      return;
    }

    if (!gameServerConnectionRef.current) {
      const joinOptions: JoinGameRequest = {
        game_server_url,
        username,
        appearance,
        type: "join",
      };

      gameServerConnectionRef.current = new GameServerConnection(joinOptions);
      setLoadingState((state) => ({ ...state, connection: true }));
      return;
    }
  }, [
    game_server_url,
    username,
    appearance,
    setLoadingState,
    loading.appearance,
  ]);

  return (
    <GameServerConnectionContext.Provider value={gameServerConnectionRef}>
      {children}
    </GameServerConnectionContext.Provider>
  );
}
