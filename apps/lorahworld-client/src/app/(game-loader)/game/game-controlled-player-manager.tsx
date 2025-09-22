"use client";

import { type PropsWithChildren, type ReactElement, useCallback, useEffect, useRef } from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import playerAppearanceDefinitionSchema, { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import useDebug from "@/hooks/useDebug";

export default function GameControlledPlayerManager({ children }: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { game_server_url, username } = useConnectionSettings();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null)

  const loadSavedAppearance = useCallback((): PlayerAppearanceDefinition | null => {
    let savedAppearance: string | null | undefined = undefined;
    try {
      savedAppearance = window.localStorage.getItem('character-appearance');
    } catch (e: unknown) {
      /** no-op */
    }
    if (savedAppearance) {
       const parsed = playerAppearanceDefinitionSchema.safeParse(JSON.parse(savedAppearance))
       if (parsed.success) {
         if (debug) {
           if (typeof console.table === 'function') {
             console.log("[loadSavedAppearance] Loaded appearance: ");
             console.table(parsed.data);
           } else {
             console.log("[loadSavedAppearance] Loaded appearance: ", parsed.data);
           }

         }
         return parsed.data
       } else {
         throw new Error("Failed to parse character appearance!")
       }
    } else {
      return null;
    }
  }, [])


  useEffect(() => {
    const savedAppearance: PlayerAppearanceDefinition | null = loadSavedAppearance();
    if (savedAppearance) {
      controlledPlayerRef.current = new ControlledPlayer(username, savedAppearance)
    } else {
      controlledPlayerRef.current = new ControlledPlayer(username, DefaultCharacterAppearance)
    }

    setLoadingState((state) => ({...state, connection: true }))
  }, [game_server_url])

  return (
    <ControlledPlayerContext.Provider value={controlledPlayerRef}>{children}</ControlledPlayerContext.Provider>
  )
}
