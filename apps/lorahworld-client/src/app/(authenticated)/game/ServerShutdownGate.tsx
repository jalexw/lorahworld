"use client";

// Follows the connection for the server shutting down under the player —
// on any page of the game, the lobby and the world alike — and swaps the
// page for the server shutdown screen when it does (see
// lib/ServerShutdown.ts). Taking the page away also takes the world away,
// so nothing keeps talking to a server that is stopping.
//
// Reconnecting reloads the page the player was on: the connection is made
// afresh from the saved connection settings, and in the world the selected
// character (also saved) joins it again, back where it was saved.

import {
  useCallback,
  useEffect,
  useReducer,
  type PropsWithChildren,
  type ReactElement,
} from "react";
import type { AnnounceServerShuttingDownEvent } from "@lorahworld/common/SocketEvents";
import ServerShutdownScreen from "@/components/server-shutdown/ServerShutdownScreen";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useLeaveGameServer from "@/hooks/useLeaveGameServer";
import {
  INITIAL_SERVER_SHUTDOWN_STATE,
  nextServerShutdownState,
} from "@/lib/ServerShutdown";

export default function ServerShutdownGate({ children }: PropsWithChildren): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { game_server_url } = useConnectionSettings();
  const leaveServer = useLeaveGameServer();
  const [state, dispatch] = useReducer(nextServerShutdownState, INITIAL_SERVER_SHUTDOWN_STATE);

  useEffect(() => {
    const socket = connectionRef.current?.io;
    if (!socket) {
      return;
    }
    const onShuttingDown = (event: AnnounceServerShuttingDownEvent): void => {
      if (event?.type === "serverShuttingDown") {
        dispatch({ type: "announced" });
      }
    };
    const onDisconnect = (reason: string): void => {
      dispatch({ type: "disconnected", reason });
    };
    socket.on("serverShuttingDown", onShuttingDown);
    socket.on("disconnect", onDisconnect);
    return (): void => {
      socket.off("serverShuttingDown", onShuttingDown);
      socket.off("disconnect", onDisconnect);
    };
  }, [connectionRef]);

  // The server is gone: Socket.IO must not quietly reconnect behind the
  // screen (it would after a drop mid-save), the screen reconnects afresh
  useEffect(() => {
    if (state.phase === "closed") {
      connectionRef.current?.disconnect();
    }
  }, [state.phase, connectionRef]);

  const reconnect = useCallback((): void => {
    window.location.reload();
  }, []);

  if (state.phase === "connected") {
    return <>{children}</>;
  }
  return (
    <ServerShutdownScreen
      state={state}
      game_server_url={game_server_url}
      onReconnect={reconnect}
      onLeave={leaveServer}
    />
  );
}
