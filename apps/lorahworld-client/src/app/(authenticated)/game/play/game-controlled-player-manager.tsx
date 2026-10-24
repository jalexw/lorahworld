"use client";

import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useDebug from "@/hooks/useDebug";
import { useGameServerConnectionRef } from "@/hooks/useGameServerConnectionRef";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type { Character } from "@/lib/Character";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";

export default function GameControlledPlayerManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const { game_server_url } = useConnectionSettings();
  const uid = useActiveUserUid();
  const character: Character | null = useSelectedCharacterStore(
    (store) => store.character,
  );
  const loading: GameInitialLoadingState = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  // The ref is what the effects below create and tear down; the state mirrors
  // it so readers of the context re-render when the controller appears or
  // goes (a ref change alone re-renders nothing)
  const controlledPlayerRef = useRef<ControlledPlayer>(null);
  const [controlledPlayer, setControlledPlayer] =
    useState<ControlledPlayer | null>(null);
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (debug) {
      console.log("[GameControlledPlayerManager] side effect running...");
    }

    if (!character || !loading.appearance) {
      if (debug) {
        console.log(
          "[GameControlledPlayerManager]",
          "Waiting on a selected character before setting up player controller... ",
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
        character,
        connection,
      });
      setControlledPlayer(controlledPlayerRef.current);
      setLoadingState((l) => ({ ...l, characterController: true }));
    }
  }, [
    game_server_url,
    uid,
    character,
    debug,
    loading.connection,
    loading.appearance,
  ]);

  // Leaving /game/play (in-game menu, cancel link, browser back) unmounts the
  // player controller but keeps the socket alive for the rest of /game/*, so
  // the server would otherwise still hold this player in the world — showing
  // them in the lobby player list and refusing to delete their character.
  // Tell the server we left, and reset the loading flags this page owns
  // (`connectionSettings`/`connection` belong to the /game layout and outlive
  // it) so a later return to /game/play joins the world from scratch.
  useEffect(() => {
    return (): void => {
      if (controlledPlayerRef.current) {
        connectionRef.current?.leaveGame();
        // Drop our own stale position so a later return to /game/play keeps
        // the character hidden until the server announces the fresh spawn.
        usePlayerMovementsStore
          .getState()
          .clearPlayerMovement(controlledPlayerRef.current.uid);
        controlledPlayerRef.current = null;
        setControlledPlayer(null);
      }
      setLoadingState((state: GameInitialLoadingState) => ({
        ...state,
        appearance: false,
        characterAnimations: false,
        physics: false,
        characterController: false,
        spawn: false,
        timeSync: false,
        join: false,
        terrain: false,
        worldView: false,
      }));
    };
  }, []);

  return (
    <ControlledPlayerUserIdContext.Provider value={uid}>
      <ControlledPlayerContext.Provider value={controlledPlayer}>
        {children}
      </ControlledPlayerContext.Provider>
    </ControlledPlayerUserIdContext.Provider>
  );
}
