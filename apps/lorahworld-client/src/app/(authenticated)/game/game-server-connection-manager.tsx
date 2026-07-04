"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
  useRef,
} from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import { useAuth } from "@schemavaults/auth-react-provider";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useInsecureDevIdentity from "@/hooks/useInsecureDevIdentity";
import useGameServerApiServerId from "@/hooks/useGameServerApiServerId";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useDebug from "@/hooks/useDebug";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { LoadingPage } from "@schemavaults/ui";

export default function GameServerConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const connectionSettings = useConnectionSettings();
  const api_server_id = useGameServerApiServerId();
  const authContext = useAuth();
  const devIdentity = useInsecureDevIdentity();
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null);

  useEffect(() => {
    if (gameServerConnectionRef.current) {
      return;
    }

    // Insecure dev mode: hand the server the self-declared uid directly; the
    // auth context is never consulted (no reachable auth server in local dev).
    if (devIdentity) {
      console.warn(
        "[GameServerConnectionManager] INSECURE DEV UID AUTH: connecting with raw uid instead of an access token.",
      );
      gameServerConnectionRef.current = new GameServerConnection(
        connectionSettings,
        { insecure_dev_uid: devIdentity.uid },
      );
      setLoadingState((state: GameInitialLoadingState) => ({
        ...state,
        connection: true,
      }));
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
    devIdentity,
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
