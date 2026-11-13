"use client";

import { createContext } from "react";

/**
 * The ways out of a running game, for whichever page hosts it: the game
 * menu's "Leave Game", the loading screen's cancel button and a world
 * deleted from under the player all `leaveGame`; the chat's `/exit`
 * leaves the server. Online they are navigations (to the lobby, to the
 * connect page); a game played offline lives on one page, where they change
 * what that page shows instead.
 */
export interface GameExit {
  /** Out of the world, back to wherever the game was entered from. */
  leaveGame: () => void;
  /**
   * Away from the game server altogether. Unset: close the socket and go to
   * the connect page (`useLeaveGameServer`'s own behaviour).
   */
  leaveServer?: () => void;
}

export const GameExitContext = createContext<GameExit | null>(null);

export default GameExitContext;
