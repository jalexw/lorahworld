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
import useConnectionSettings from "@/hooks/useConnectionSettings";
import type { InsecureDevIdentity } from "@/hooks/useInsecureDevIdentity";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import type { GameInitialLoadingState } from "@/lib/GameInitialLoadingState";
import { LoadingPage } from "@schemavaults/ui";

export interface DevGameServerConnectionManagerProps extends PropsWithChildren {
  identity: InsecureDevIdentity;
}

export default function DevGameServerConnectionManager({
  identity,
  children,
}: DevGameServerConnectionManagerProps): ReactElement {
  const connectionSettings = useConnectionSettings();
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
    gameServerConnectionRef.current = new GameServerConnection(
      connectionSettings,
      { insecure_dev_uid: identity.uid },
    );
    setLoadingState((state: GameInitialLoadingState) => ({
      ...state,
      connection: true,
    }));
  }, [connectionSettings, identity, setLoadingState]);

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
