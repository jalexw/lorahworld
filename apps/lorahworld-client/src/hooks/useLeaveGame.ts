"use client";

import { useContext } from "react";
import GameExitContext, { type GameExit } from "@/contexts/GameExitContext";

/**
 * Leave the running game for wherever it was entered from (the lobby; the
 * offline menu) — see `contexts/GameExitContext.ts`.
 */
export default function useLeaveGame(): () => void {
  const exit: GameExit | null = useContext(GameExitContext);
  if (!exit) {
    throw new Error(
      "Expected useLeaveGame() to be called within <GameExitContext.Provider>!",
    );
  }
  return exit.leaveGame;
}
