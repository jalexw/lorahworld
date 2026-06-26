"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { LoadingPage, useToast } from "@schemavaults/ui";
import GameServerApiServerIdContext from "@/contexts/GameServerApiServerIdContext";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import fetchGameServerApiServerId from "@/lib/fetchGameServerApiServerId";

/**
 * Discovers the game server's SchemaVaults API server id (the audience that
 * access tokens must be scoped to) and exposes it via context, so descendants
 * such as the connection manager can read a ready value synchronously.
 */
export default function GameServerApiServerIdProvider({
  children,
}: PropsWithChildren): ReactElement {
  const { game_server_url } = useConnectionSettings();
  const router = useRouter();
  const { toast } = useToast();
  const [apiServerId, setApiServerId] = useState<string | null>(null);
  // Guards against React StrictMode's double-invoked effect firing two fetches.
  const fetchingRef = useRef<boolean>(false);

  const onDiscovered = useEffectEvent((id: string): void => {
    setApiServerId(id);
    return;
  });

  const onDiscoveryFailed = useEffectEvent((message: string): void => {
    console.error("Failed to discover game server API server id: ", message);
    toast({
      variant: "destructive",
      title: "Could not reach the game server",
      description: message,
    });
    router.push("/connect");
    return;
  });

  useEffect((): void => {
    if (fetchingRef.current || apiServerId) {
      return;
    }
    fetchingRef.current = true;

    fetchGameServerApiServerId(game_server_url)
      .then((id: string): void => onDiscovered(id))
      .catch((e: unknown): void => {
        fetchingRef.current = false;
        onDiscoveryFailed(e instanceof Error ? e.message : String(e));
      });
  }, [game_server_url, apiServerId]);

  if (!apiServerId) {
    return <LoadingPage message="Discovering game server identity..." />;
  }

  return (
    <GameServerApiServerIdContext.Provider value={apiServerId}>
      {children}
    </GameServerApiServerIdContext.Provider>
  );
}
