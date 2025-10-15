"use client";

import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useSavedCharacterAppearance from "@/hooks/useSavedCharacterAppearance";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import {
  FC,
  useEffect,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from "react";

export interface GameControlledCharacterAppearanceProviderProps
  extends PropsWithChildren {
  fallback: FC;
}

function GameControlledCharacterAppearanceProvider({
  children,
  fallback,
}: GameControlledCharacterAppearanceProviderProps): ReactElement {
  const debug: boolean = useDebug();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();

  const [playerAppearance, setPlayerAppearance] =
    useState<PlayerAppearanceDefinition>(DefaultCharacterAppearance);

  const savedAppearance: PlayerAppearanceDefinition | null =
    useSavedCharacterAppearance();

  useEffect((): void => {
    if (savedAppearance) {
      if (debug) {
        console.log("Saved appearance found: ", savedAppearance);
      }
      setPlayerAppearance(savedAppearance);
    } else {
      if (debug) {
        console.log(
          "No saved appearance found, using default appearance: ",
          DefaultCharacterAppearance,
        );
      }
      setPlayerAppearance(DefaultCharacterAppearance);
    }
    setLoadingState((state) => ({ ...state, appearance: true }));
  }, [debug, savedAppearance, setPlayerAppearance, setLoadingState]);

  if (!loading.appearance) {
    const Fallback = fallback;
    return <Fallback />;
  }

  return (
    <SavedCharacterAppearanceContext.Provider value={playerAppearance}>
      {children}
    </SavedCharacterAppearanceContext.Provider>
  );
}

export default GameControlledCharacterAppearanceProvider;
