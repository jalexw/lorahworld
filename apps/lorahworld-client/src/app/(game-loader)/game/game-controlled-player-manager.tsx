"use client";

import { type PropsWithChildren, type ReactElement, useEffect, useRef } from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import playerAppearanceDefinitionSchema, { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";

export default function GameControlledPlayerManager({ children }: PropsWithChildren): ReactElement {
  const { game_server_url, username } = useConnectionSettings();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null)

  useEffect(() => {
    const savedAppearance: string | null | undefined = window.localStorage.getItem('character-appearance');
    if (savedAppearance) {
       const parsed = playerAppearanceDefinitionSchema.safeParse(JSON.parse(savedAppearance))
       if (parsed.success) {
         controlledPlayerRef.current = new ControlledPlayer(username, parsed.data)
       } else {
         throw new Error("Failed to parse character appearance!")
       }
    } else {
      controlledPlayerRef.current = new ControlledPlayer(username, DefaultCharacterAppearance)
    }

    setLoadingState((state) => ({...state, connection: true }))
  }, [game_server_url])

  return (
    <ControlledPlayerContext.Provider value={controlledPlayerRef}>{children}</ControlledPlayerContext.Provider>
  )
}
