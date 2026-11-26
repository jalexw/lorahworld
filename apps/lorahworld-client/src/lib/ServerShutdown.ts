// ServerShutdown.ts
//
// What the client makes of the game server going down while it is
// connected. A server shutting down gracefully (a restart, a deploy) first
// announces it (`serverShuttingDown`), then stops its worlds — each saving
// the players in it — and only then disconnects every socket itself
// (Socket.IO's "io server disconnect"). So:
//
//   connected ──serverShuttingDown──▶ saving ──"io server disconnect"──▶ closed, saved
//                                        └──any other drop─────────────▶ closed, not confirmed
//   connected ──"io server disconnect" (unannounced)───────────────────▶ closed, not confirmed
//
// Any other drop while connected (a network blip, a crash) is left to
// Socket.IO's own reconnection. The screen for the phases is
// components/server-shutdown/; the gate that follows the socket,
// app/(authenticated)/game/ServerShutdownGate.tsx.

import type { GameServerStatus } from "./GameServerStatus";

/** The reason Socket.IO gives when the server disconnected the socket itself. */
export const SERVER_DISCONNECT_REASON = "io server disconnect" as const satisfies string;

export type ServerShutdownState =
  | { phase: "connected" }
  /** The server announced it is shutting down and is saving its worlds. */
  | { phase: "saving" }
  /**
   * The server is gone. `saved`: it disconnected the socket after
   * announcing the shutdown, i.e. once its worlds had saved everyone.
   */
  | { phase: "closed"; saved: boolean; announced: boolean };

export type ServerShutdownEvent =
  | { type: "announced" }
  | { type: "disconnected"; reason: string };

export const INITIAL_SERVER_SHUTDOWN_STATE: ServerShutdownState = { phase: "connected" };

/** The next state after something happens on the socket (a reducer). */
export function nextServerShutdownState(
  state: ServerShutdownState,
  event: ServerShutdownEvent,
): ServerShutdownState {
  switch (event.type) {
    case "announced":
      return state.phase === "connected" ? { phase: "saving" } : state;
    case "disconnected":
      if (state.phase === "saving") {
        return {
          phase: "closed",
          saved: event.reason === SERVER_DISCONNECT_REASON,
          announced: true,
        };
      }
      if (state.phase === "connected" && event.reason === SERVER_DISCONNECT_REASON) {
        return { phase: "closed", saved: false, announced: false };
      }
      return state;
  }
}

/** Whether to reconnect: the server is gone, and back up again. */
export function shouldReconnectAfterShutdown(
  state: ServerShutdownState,
  status: GameServerStatus | "checking",
): boolean {
  return state.phase === "closed" && status === "online";
}

export interface ServerShutdownCopy {
  title: string;
  description: string;
}

/**
 * What the shutdown screen says. It only says the player's progress was
 * saved when the server confirmed it by disconnecting them after the save.
 */
export function describeServerShutdown(
  state: Exclude<ServerShutdownState, { phase: "connected" }>,
): ServerShutdownCopy {
  if (state.phase === "saving") {
    return {
      title: "The server is shutting down",
      description: "Saving your progress… Hold on while the server stores everything you carry.",
    };
  }
  if (state.saved) {
    return {
      title: "The server has shut down",
      description:
        "Your progress was saved. You will be reconnected as soon as the server is back.",
    };
  }
  if (state.announced) {
    return {
      title: "The server has shut down",
      description:
        "It stopped before confirming your progress was saved, so your last minute or so of play may be lost. You will be reconnected as soon as it is back.",
    };
  }
  return {
    title: "The server closed the connection",
    description: "You will be reconnected as soon as the server is back.",
  };
}
