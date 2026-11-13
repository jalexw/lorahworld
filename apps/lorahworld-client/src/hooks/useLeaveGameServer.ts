"use client";

import { useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import GameExitContext, { type GameExit } from "@/contexts/GameExitContext";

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
 *
 * A page that hosts the game some other way (offline play, whose server is
 * not somewhere to navigate away from) supplies its own way out through
 * `GameExitContext`.
 */
export default function useLeaveGameServer(): () => void {
  const router = useRouter();
  const connectionRef = useGameServerConnectionRef();

  const exit: GameExit | null = useContext(GameExitContext);
  const leaveServerOverride: (() => void) | undefined = exit?.leaveServer;

  return useCallback((): void => {
    if (leaveServerOverride) {
      leaveServerOverride();
      return;
    }
    connectionRef.current?.disconnect();
    router.push("/connect");
  }, [connectionRef, router, leaveServerOverride]);
}
