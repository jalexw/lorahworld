"use client";

import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import { useContext } from "react";

/**
 * The local player's controller, or null while it does not exist: before
 * GameControlledPlayerManager has created it and after it is torn down
 * (leaving the page, or a world rejoin remounting the game). Reactive — a
 * component re-renders when the controller appears or goes.
 */
export function useOptionalControlledPlayer(): ControlledPlayer | null {
  const player: ControlledPlayer | null | undefined = useContext(
    ControlledPlayerContext,
  );
  if (player === undefined) {
    throw new Error(
      "The controlled player is only available under GameControlledPlayerManager (the /game/play page)!",
    );
  }
  return player;
}

/**
 * The local player's controller, for the game itself: GameLogicProvider only
 * renders the game logic, the scene and the HUD once the controller exists
 * (`canRenderGameLogic`), so everything under it can rely on this. Anything
 * that may render before then must use {@link useOptionalControlledPlayer}
 * and handle the null.
 */
function useControlledPlayer(): ControlledPlayer {
  const player: ControlledPlayer | null = useOptionalControlledPlayer();
  if (!player) {
    throw new Error(
      "The controlled player does not exist yet: render this under GameLogicProvider, which waits for it, or use useOptionalControlledPlayer()!",
    );
  }
  return player;
}

export { useControlledPlayer, useControlledPlayer as default };
