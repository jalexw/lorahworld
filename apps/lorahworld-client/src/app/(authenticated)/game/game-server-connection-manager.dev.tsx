"use client";

// DEV ONLY variant of GameServerConnectionManager: connects to the game server
// with the self-declared uid from the connect form instead of an access token
// (the server must run with DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true). Loaded
// dynamically (development builds only) by the dispatcher in
// ./game-server-connection-manager.tsx; contains no SchemaVaults auth imports.

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
  useRef,
} from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import toastGameServerConnectError from "@/components/game-server-connect-error/toast-game-server-connect-error";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useDebug from "@/hooks/useDebug";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { LoadingPage, useToast } from "@schemavaults/ui";
import { useRouter } from "next/navigation";

export default function DevGameServerConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const router = useRouter();
  const { toast } = useToast();
  const connectionSettings = useConnectionSettings();
  const uid: string = connectionSettings.uid;
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null);

  useEffect(() => {
    if (gameServerConnectionRef.current) {
      return;
    }

    // Hand the server the self-declared uid directly; the auth context is
    // never consulted (there is no reachable auth server in local dev).
    console.warn(
      "[GameServerConnectionManager] INSECURE DEV UID AUTH: connecting with raw uid instead of an access token.",
    );
    const connection = new GameServerConnection(
      connectionSettings,
      { insecure_dev_uid: uid },
      {
        // A refused handshake (wrong/missing game server password, or a server
        // that is not running with insecure dev uid auth) is terminal —
        // Socket.IO does not retry — so send the player back to /connect.
        onConnectError: (e: Error): void => {
          toastGameServerConnectError(toast, e);
          router.push("/connect");
        },
      },
    );
    gameServerConnectionRef.current = connection;

    if (debug) {
      console.log(
        "[GameServerConnectionManager] Initialized connection: ",
        connection,
      );
    }

    setLoadingState((state: GameInitialLoadingState) => ({
      ...state,
      connection: true,
    }));
  }, [connectionSettings, uid, setLoadingState, debug, router, toast]);

  if (!loading.connection) {
    return (
      <LoadingPage
        message={`Initializing connection to game server '${connectionSettings.game_server_url}'...`}
      />
    )
  }

  return (
    <GameServerConnectionContext.Provider value={gameServerConnectionRef}>
      {children}
    </GameServerConnectionContext.Provider>
  );
}
