"use client";

// Auth-only variant of GameServerConnectionManager: connects to the game
// server with a fresh SchemaVaults access token scoped to the discovered
// audience. Loaded dynamically by the dispatcher in
// ./game-server-connection-manager.tsx; the insecure dev counterpart lives in
// ./game-server-connection-manager.dev.tsx and never shares a module with
// this one.

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
  useRef,
} from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import toastGameServerConnectError from "@/components/game-server-connect-error/toast-game-server-connect-error";
import { useAuth } from "@schemavaults/auth-react-provider";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameServerApiServerId from "@/hooks/useGameServerApiServerId";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useDebug from "@/hooks/useDebug";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { LoadingPage, useToast } from "@schemavaults/ui";
import { useRouter } from "next/navigation";

export default function AuthGameServerConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const router = useRouter();
  const { toast } = useToast();
  const connectionSettings = useConnectionSettings();
  const api_server_id = useGameServerApiServerId();
  const authContext = useAuth();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null);

  useEffect(() => {
    if (gameServerConnectionRef.current) {
      return;
    }

    if (!authContext.ready) {
      return;
    }

    const authClientRef = authContext.client;

    // The audience is already resolved (GameServerApiServerIdProvider); hand the
    // connection a provider that mints a fresh access token scoped to it on
    // every (re)connection.
    const connection = new GameServerConnection(
      connectionSettings,
      async (): Promise<string> => {
        const authClient = authClientRef.current;
        if (!authClient) {
          throw new Error("Auth client is not available to acquire an access token.");
        }
        const accessToken = await authClient.acquireAccessToken({
          audience: api_server_id,
          ensure_fresh: true,
        });
        return accessToken.token;
      },
      {
        // A refused handshake (wrong/missing game server password, rejected
        // access token) is terminal — Socket.IO does not retry — so send the
        // player back to /connect instead of leaving them on the loading page.
        onConnectError: (e: Error): void => {
          toastGameServerConnectError(toast, e);
          router.push("/connect");
        },
      },
    );
    gameServerConnectionRef.current = connection;

    if (debug) {
      console.log(
        "[GameConnectionManager] Initialized connection: ",
        connection,
      );
    }

    setLoadingState((state: GameInitialLoadingState) => ({
      ...state,
      connection: true,
    }));
  }, [
    authContext,
    connectionSettings,
    api_server_id,
    setLoadingState,
    debug,
    router,
    toast,
  ]);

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
