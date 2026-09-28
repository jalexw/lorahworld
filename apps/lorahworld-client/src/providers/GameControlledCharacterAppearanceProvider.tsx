"use client";

import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type { Character } from "@/lib/Character";
import { useRouter } from "next/navigation";
import {
  FC,
  useEffect,
  type PropsWithChildren,
  type ReactElement,
} from "react";

export interface GameControlledCharacterAppearanceProviderProps
  extends PropsWithChildren {
  fallback: FC;
}

/**
 * Provides the appearance of the character the user selected on the
 * characters page. When no character is selected yet (e.g. the user navigated
 * straight to the play page), they are sent to the characters page to
 * create/select one.
 */
function GameControlledCharacterAppearanceProvider({
  children,
  fallback,
}: GameControlledCharacterAppearanceProviderProps): ReactElement {
  const debug: boolean = useDebug();
  const router = useRouter();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();

  const selectedCharacter: Character | null = useSelectedCharacterStore(
    (store) => store.character,
  );

  useEffect((): void => {
    if (!selectedCharacter) {
      if (debug) {
        console.log(
          "No character selected; redirecting to the characters page to pick one.",
        );
      }
      router.replace("/game/characters");
      return;
    }
    if (debug) {
      console.log(
        `Playing as character '${selectedCharacter.name}' with appearance: `,
        selectedCharacter.appearance,
      );
    }
    setLoadingState((state) => ({ ...state, appearance: true }));
  }, [debug, selectedCharacter, setLoadingState, router]);

  if (!loading.appearance || !selectedCharacter) {
    const Fallback = fallback;
    return <Fallback />;
  }

  return (
    <SavedCharacterAppearanceContext.Provider
      value={selectedCharacter.appearance}
    >
      {children}
    </SavedCharacterAppearanceContext.Provider>
  );
}

export default GameControlledCharacterAppearanceProvider;
