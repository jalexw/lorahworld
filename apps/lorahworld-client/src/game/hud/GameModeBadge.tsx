"use client";

import type { ReactNode } from "react";
import { DEFAULT_GAME_MODE_ID } from "@lorahworld/common/GameModes";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerGameMode from "@/game/hooks/usePlayerGameMode";
import useDungeonStatusStore from "@/stores/useDungeonStatusStore";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";

/**
 * Top-centre banner while the local player is in a game mode other than
 * survival (a spectator, a map editor): which mode, whether anyone can see
 * them, how a flier moves and — editing the map — where its palette is.
 * Sits under the dungeon banner or the tutorial panel when there is one;
 * nothing in survival.
 */
export function GameModeBadge(): ReactNode {
  const uid: string = useActiveUserUid();
  const mode = usePlayerGameMode(uid);
  const inDungeon: boolean = useDungeonStatusStore((state) => state.status !== null);
  const inTutorial: boolean = useTutorialStatusStore((state) => state.status !== null);
  if (mode.id === DEFAULT_GAME_MODE_ID) {
    return null;
  }
  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center rounded bg-black/60 px-3 py-1 text-white pointer-events-none select-none ${inTutorial ? "top-48" : inDungeon ? "top-28" : "top-3"}`}
      aria-live="polite"
    >
      <p className="font-display text-sm font-bold tracking-wide text-primary">
        {mode.display_name} mode
      </p>
      <p className="text-xs text-white/80">
        {mode.visible ? "" : "Unseen by other players · "}
        {mode.movement === "noclip_flight"
          ? "Jump to rise · crouch to sink · sprint to fly faster"
          : ""}
        {mode.edits_map ? " · P opens the palette" : ""}
      </p>
    </div>
  );
}

export default GameModeBadge;
