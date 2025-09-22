import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import useDebug from "@/hooks/useDebug";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import playerAppearanceDefinitionSchema, {type PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import { useCallback, useEffect, useMemo, useState, type PropsWithChildren, type ReactElement } from "react";

function SavedCharacterAppearanceManager({ children }: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();

  const setLoadingState = useGameLoadingStateDispatch();

  const [playerAppearance, setPlayerAppearance] = useState<PlayerAppearanceDefinition>(DefaultCharacterAppearance)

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
         } // end debug logging of saved appearance
         return parsed.data
       } else {
         throw new Error("Failed to parse character appearance!")
       }
    } else {
      return null;
    }
  }, [debug])

  useEffect((): void => {
    const saved = loadSavedAppearance();
    if (saved) {
      setPlayerAppearance(saved);
    } else {
      if (debug) {
        console.log("No saved appearance found, using default appearance...")
      }
      setPlayerAppearance(DefaultCharacterAppearance)
    }
    setLoadingState((state) => ({...state, appearance: true }))
  }, [debug, loadSavedAppearance])

  return (
    <SavedCharacterAppearanceContext.Provider value={playerAppearance}>
      {children}
    </SavedCharacterAppearanceContext.Provider>
  );
}

export default SavedCharacterAppearanceManager;
