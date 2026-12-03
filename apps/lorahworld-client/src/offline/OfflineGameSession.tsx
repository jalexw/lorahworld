"use client";

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from "react";
import { LoadingPage } from "@schemavaults/ui";
import type { Character, PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type {
  AnnounceCharacterActionRejectedEvent,
  AnnounceCharacterCreatedEvent,
} from "@lorahworld/common/SocketEvents";
import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";
import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type GameServerConnection from "@/lib/GameServerConnection";
import GameServerCharactersWatcher from "@/app/(authenticated)/game/GameServerCharactersWatcher";
import GameServerChatWatcher from "@/app/(authenticated)/game/GameServerChatWatcher";
import GameServerAdminStatusWatcher from "@/app/(authenticated)/game/GameServerAdminStatusWatcher";
import GameServerPlayerListWatcher from "@/app/(authenticated)/game/GameServerPlayerListWatcher";
import GameServerPartyWatcher from "@/app/(authenticated)/game/GameServerPartyWatcher";
import connectLocalGameServer, {
  type LocalGameServerSession,
} from "./connect-local-game-server";
import { offlineConnectionSettings } from "./offline-game-settings";

export interface OfflineGameSessionProps extends PropsWithChildren {
  uid: string;
  /** The session's character: created on the fresh server as it starts. */
  characterName: string;
  characterAppearance: PlayerAppearanceDefinition;
  tutorial: boolean;
  /** The local server could not start, or refused the character. */
  onFailed: (reason: string) => void;
}

/**
 * One offline session: a local game server in a Web Worker, the game's
 * connection to it, and the session's character — everything the game's
 * pages get from the `/game` layout and the lobby when playing online. Its
 * children (the game, the paused menu) render once the character exists and
 * is selected. Unmounting ends the session: the worker is terminated and the
 * world it held is gone.
 */
export default function OfflineGameSession({
  uid,
  characterName,
  characterAppearance,
  tutorial,
  onFailed,
  children,
}: OfflineGameSessionProps): ReactElement {
  const connectionRef = useRef<GameServerConnection | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const [characterReady, setCharacterReady] = useState<boolean>(false);
  const setLoadingState = useGameLoadingStateDispatch();
  const connectionSettings = useMemo(() => offlineConnectionSettings(uid), [uid]);

  const reportFailure = useEffectEvent((reason: string): void => onFailed(reason));

  // The session's server and connection, for as long as this is mounted
  useEffect(() => {
    // The selected character is shared (and persisted) with online play:
    // put back whichever was selected once the session ends
    const selectedBefore: Character | null =
      useSelectedCharacterStore.getState().character;
    const restoreSelectedCharacter = (): void => {
      if (selectedBefore) {
        useSelectedCharacterStore.getState().selectCharacter(selectedBefore);
      } else {
        useSelectedCharacterStore.getState().clearSelectedCharacter();
      }
    };

    const session: LocalGameServerSession = connectLocalGameServer({
      uid,
      tutorial,
      handlers: {
        onConnectError: (e: Error): void => reportFailure(e.message),
      },
    });
    connectionRef.current = session.connection;
    const onConnect = (): void => {
      setConnected(true);
      setLoadingState((state) => ({
        ...state,
        connectionSettings: true,
        connection: true,
      }));
    };
    session.connection.io.on("connect", onConnect);
    if (session.connection.io.connected) {
      onConnect();
    }
    // A closed tab runs no cleanup: restore the selection on the way out too
    window.addEventListener("pagehide", restoreSelectedCharacter);

    return (): void => {
      window.removeEventListener("pagehide", restoreSelectedCharacter);
      session.terminate();
      connectionRef.current = null;
      restoreSelectedCharacter();
      setLoadingState((state) => ({
        ...state,
        connectionSettings: false,
        connection: false,
      }));
    };
  }, [uid, tutorial, setLoadingState]);

  // The server is brand new: the session's character is created on it
  useEffect(() => {
    const connection: GameServerConnection | null = connectionRef.current;
    if (!connected || !connection) {
      return;
    }
    const onCharacterCreated = (event: AnnounceCharacterCreatedEvent): void => {
      useSelectedCharacterStore.getState().selectCharacter(event.character);
      setCharacterReady(true);
    };
    const onCharacterActionRejected = (
      event: AnnounceCharacterActionRejectedEvent,
    ): void => {
      if (event.action === "createCharacter") {
        reportFailure(event.reason);
      }
    };
    connection.io.on("characterCreated", onCharacterCreated);
    connection.io.on("characterActionRejected", onCharacterActionRejected);
    connection.createCharacter({
      type: "createCharacter",
      name: characterName,
      appearance: characterAppearance,
    });
    return (): void => {
      connection.io.off("characterCreated", onCharacterCreated);
      connection.io.off("characterActionRejected", onCharacterActionRejected);
    };
    // The character is created once per session, from what it started with
  }, [connected]);

  if (!connected) {
    return <LoadingPage message="Starting the game server on this device..." />;
  }

  return (
    <ConnectionSettingsContext.Provider value={connectionSettings}>
      <ControlledPlayerUserIdContext.Provider value={uid}>
        <GameServerConnectionContext.Provider value={connectionRef}>
          {characterReady ? (
            children
          ) : (
            <LoadingPage message="Creating your character..." />
          )}
          <GameServerCharactersWatcher />
          <GameServerChatWatcher />
          <GameServerPlayerListWatcher />
          <GameServerPartyWatcher />
          <GameServerAdminStatusWatcher />
        </GameServerConnectionContext.Provider>
      </ControlledPlayerUserIdContext.Provider>
    </ConnectionSettingsContext.Provider>
  );
}
