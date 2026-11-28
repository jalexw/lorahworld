"use client";

import type { ReactNode } from "react";
import useGamepadStore from "@/stores/useGamepadStore";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerGameMode from "@/game/hooks/usePlayerGameMode";
import {
  formatGamepadLegend,
  gamepadLegend,
} from "@/game/controls/gamepad/gamepad-legend";

/**
 * The controller's legend — every binding, named as printed on the
 * player's own pad (and a map editor's own) — where the mouse's hint goes,
 * once a pad is picked up, for its first stretch of play
 * (`GAMEPAD_LEGEND_SECONDS`). Not while a conversation is up: its panel
 * says what to press.
 */
export default function GamepadControlsHint(): ReactNode {
  const active: boolean = useGamepadStore((state) => state.active);
  const seen: boolean = useGamepadStore((state) => state.legendSeen);
  const family = useGamepadStore((state) => state.family);
  const uid: string = useActiveUserUid();
  const editsMap: boolean = usePlayerGameMode(uid).edits_map;
  const talking: boolean = useNpcDialogStore((state) => state.open);

  if (!active || seen || talking) {
    return null;
  }

  return (
    <div
      data-testid="gamepad-controls-hint"
      className="pointer-events-none absolute bottom-32 left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 select-none rounded bg-black/50 px-3 py-1 text-center text-xs text-white/90 sm:max-w-3xl"
    >
      {formatGamepadLegend(gamepadLegend(family, editsMap))}
    </div>
  );
}
