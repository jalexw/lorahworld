"use client";

import { type PropsWithChildren, type ReactElement, useEffect, useRef } from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useSavedCharacterAppearance from "@/hooks/useSavedCharacterAppearance";

export default function GameControlledPlayerManager({ children }: PropsWithChildren): ReactElement {
  const { game_server_url, username } = useConnectionSettings();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null)
  const appearance = useSavedCharacterAppearance();

  useEffect(() => {
    if (!controlledPlayerRef.current) {
      controlledPlayerRef.current = new ControlledPlayer(username, appearance)
    }

    setLoadingState((state) => ({...state, appearance: true }))
  }, [game_server_url])

  return (
    <ControlledPlayerContext.Provider value={controlledPlayerRef}>
      {children}
    </ControlledPlayerContext.Provider>
  )
}
