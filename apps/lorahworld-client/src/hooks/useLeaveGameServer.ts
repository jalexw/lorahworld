"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";

/**
 * Leave the game server: close the socket, then go back to the connect page.
 *
 * The socket has to be closed before navigating — `/connect` lives outside
 * the `/game` layout, so the connection manager unmounts without ever hanging
 * up on the server otherwise, and the player stays listed online. The server
 * treats the dropped socket like a `playerLeave`, so nothing is sent first.
 *
 * Shared by the dashboard sidebar's "Leave Server" button and the chat's
 * `/exit` command (in the lobby chat panel and the in-game overlay alike).
 */
export default function useLeaveGameServer(): () => void {
  const router = useRouter();
  const connectionRef = useGameServerConnectionRef();

  return useCallback((): void => {
    connectionRef.current?.disconnect();
    router.push("/connect");
  }, [connectionRef, router]);
}
