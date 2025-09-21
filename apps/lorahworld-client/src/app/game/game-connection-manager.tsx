"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import { type PropsWithChildren, type ReactElement, useEffect, useRef } from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";

export default function GameConnectionManager({ children }: PropsWithChildren): ReactElement {
  const { game_server_url } = useConnectionSettings();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null)

  useEffect(() => {
    if (!gameServerConnectionRef.current) {
      gameServerConnectionRef.current  = new GameServerConnection({ game_server_url })
      setLoadingState((state) => ({...state, connection: true }))
    }
  }, [game_server_url])

  return (
    <GameServerConnectionContext.Provider value={gameServerConnectionRef}>{children}</GameServerConnectionContext.Provider>
  )
}
