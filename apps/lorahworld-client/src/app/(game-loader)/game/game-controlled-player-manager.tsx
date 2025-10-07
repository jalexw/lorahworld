"use client";

import { type PropsWithChildren, type ReactElement, useEffect, useRef } from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useSavedCharacterAppearance from "@/hooks/useSavedCharacterAppearance";
import useDebug from "@/hooks/useDebug";

export default function GameControlledPlayerManager({ children }: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { game_server_url, username } = useConnectionSettings();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null)
  const appearance = useSavedCharacterAppearance();

  useEffect(() => {
    if (!controlledPlayerRef.current) {
      if (debug) {
        console.log("Creating instance of ControlledPlayer for user: ", username);
      }
      controlledPlayerRef.current = new ControlledPlayer(username, appearance)
    }
  }, [game_server_url, username, appearance, debug])

  return (
    <ControlledPlayerContext.Provider value={controlledPlayerRef}>
      {children}
    </ControlledPlayerContext.Provider>
  )
}
