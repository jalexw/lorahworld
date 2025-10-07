"use client";

import { type PropsWithChildren, type ReactElement, useEffect, useRef } from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameLoadingState, { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useSavedCharacterAppearance from "@/hooks/useSavedCharacterAppearance";
import useDebug from "@/hooks/useDebug";
import useGameConnection, { useGameConnectionRef } from "@/game/hooks/useGameConnection";

export default function GameControlledPlayerManager({ children }: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { game_server_url, username } = useConnectionSettings();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null)
  const appearance = useSavedCharacterAppearance();
  const connection = useGameConnectionRef();

  useEffect(() => {
    if (!loading.connection || !connection.current) {
      if (debug) {
        console.log("Waiting on game server connection before setting up player controller... ");
      }
      return;
    }

    if (!controlledPlayerRef.current) {
      if (debug) {
        console.log("Creating instance of ControlledPlayer for user: ", username);
      }
      controlledPlayerRef.current = new ControlledPlayer({
        username,
        appearance,
        connection: connection.current
      })
      setLoadingState(l => ({ ...l, characterController: true }))
    }
  }, [game_server_url, username, appearance, debug, connection, loading.connection])

  return (
    <ControlledPlayerContext.Provider value={controlledPlayerRef}>
      {children}
    </ControlledPlayerContext.Provider>
  )
}
