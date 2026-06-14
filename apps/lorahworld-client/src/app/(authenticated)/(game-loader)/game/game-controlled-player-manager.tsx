"use client";

import {
  type PropsWithChildren,
  type ReactElement,
  useContext,
  useEffect,
  useRef,
} from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useDebug from "@/hooks/useDebug";
import { useGameConnectionRef } from "@/game/hooks/useGameConnection";
import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";

export default function GameControlledPlayerManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { game_server_url, username } = useConnectionSettings();
  const loading: GameInitialLoadingState = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null);
  const appearance: PlayerAppearanceDefinition | null = useContext(
    SavedCharacterAppearanceContext,
  );
  const connection = useGameConnectionRef();

  useEffect(() => {
    if (debug) {
      console.log("[GameControlledPlayerManager] side effect running...");
    }

    if (!appearance || !loading.appearance) {
      if (debug) {
        console.log(
          "[GameControlledPlayerManager]",
          "Waiting on loading local settings for character appearance... ",
        );
      }
      return;
    }

    if (!loading.connection || !connection.current) {
      if (debug) {
        console.log(
          "[GameControlledPlayerManager]",
          "Waiting on game server connection before setting up player controller... ",
        );
      }
      return;
    }

    if (!controlledPlayerRef.current) {
      if (debug) {
        console.log(
          "[GameControlledPlayerManager]",
          "Creating instance of ControlledPlayer for user: ",
          username,
        );
      }
      controlledPlayerRef.current = new ControlledPlayer({
        username,
        appearance,
        connection: connection.current,
      });
      setLoadingState((l) => ({ ...l, characterController: true }));
    }
  }, [
    game_server_url,
    username,
    appearance,
    debug,
    connection,
    loading.connection,
    loading.appearance,
  ]);

  return (
    <ControlledPlayerUserIdContext.Provider value={uid}>
      <ControlledPlayerContext.Provider value={controlledPlayerRef}>
        {children}
      </ControlledPlayerContext.Provider>
    </ControlledPlayerUserIdContext.Provider>
  );
}
