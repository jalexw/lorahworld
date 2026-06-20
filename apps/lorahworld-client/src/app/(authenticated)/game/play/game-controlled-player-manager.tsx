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
import { useGameServerConnectionRef } from "@/hooks/useGameServerConnectionRef";
import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useUsername from "@/game/hooks/useUsername";

export default function GameControlledPlayerManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { game_server_url } = useConnectionSettings();
  const uid = useActiveUserUid();
  const username = useUsername();
  const loading: GameInitialLoadingState = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const controlledPlayerRef = useRef<ControlledPlayer>(null);
  const appearance: PlayerAppearanceDefinition | null = useContext(
    SavedCharacterAppearanceContext,
  );
  const connectionRef = useGameServerConnectionRef();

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

    if (!loading.connection || !connectionRef.current) {
      if (debug) {
        console.log(
          "[GameControlledPlayerManager]",
          "Waiting on game server connection before setting up player controller... ",
        );
      }
      return;
    }
    const connection = connectionRef.current;

    if (!controlledPlayerRef.current) {
      controlledPlayerRef.current = new ControlledPlayer({
        uid,
        username,
        appearance,
        connection,
      });
      setLoadingState((l) => ({ ...l, characterController: true }));
    }
  }, [
    game_server_url,
    uid,
    username,
    appearance,
    debug,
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
