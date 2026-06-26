"use client";

import GameServerConnectionContext from "@/contexts/GameServerConnectionContext";
import {
  type PropsWithChildren,
  type ReactElement,
  useContext,
  useEffect,
  useRef,
} from "react";
import GameServerConnection from "@/lib/GameServerConnection";
import { useAuth } from "@schemavaults/auth-react-provider";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameServerApiServerId from "@/hooks/useGameServerApiServerId";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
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
  const loading = useGameLoadingState();
  const setLoadingState = useGameLoadingStateDispatch();
  const gameServerConnectionRef = useRef<GameServerConnection>(null);
  const appearance: PlayerAppearanceDefinition | null = useContext(
    SavedCharacterAppearanceContext,
  );

  if (!appearance) {
    throw new Error(
      "Expected player appearance to be stored in context by this point in render pipeline",
    );
  }

  useEffect(() => {
    if (!authContext.ready) {
      return;
    }
    if (gameServerConnectionRef.current) {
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
