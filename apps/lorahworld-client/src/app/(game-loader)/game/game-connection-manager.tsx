"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import { type PropsWithChildren, type ReactElement, useEffect, useMemo, useRef } from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import useSavedCharacterAppearance from "@/hooks/useSavedCharacterAppearance";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";

export default function GameConnectionManager({ children }: PropsWithChildren): ReactElement {
  const { username, game_server_url } = useConnectionSettings();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null)
  const unMemodplayerAppearance = useSavedCharacterAppearance();
  const memodPlayerAppearance = useMemo(() => unMemodplayerAppearance, []);

  useEffect(() => {
    if (!gameServerConnectionRef.current) {
      const joinOptions: JoinGameRequest = {
        game_server_url,
        username,
        appearance: memodPlayerAppearance,
        type: "join"
      }

      gameServerConnectionRef.current  = new GameServerConnection(joinOptions)
      setLoadingState((state) => ({ ...state, connection: true }));
      return;
    }
  }, [game_server_url, username, memodPlayerAppearance])

  return (
    <GameServerConnectionContext.Provider value={gameServerConnectionRef}>
      {children}
    </GameServerConnectionContext.Provider>
  )
}
