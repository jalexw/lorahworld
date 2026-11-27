"use client";

import type { ReactElement } from "react";
import usePageGamepadNavigation from "@/game/controls/gamepad/page/usePageGamepadNavigation";
import useGamepadFocusRing from "@/game/controls/gamepad/menu/useGamepadFocusRing";
import GamepadPageHint from "./GamepadPageHint";
import OnScreenKeyboard from "./OnScreenKeyboard";

/**
 * A gamepad on the pages outside the game — the title screen, the lobby,
 * the character editor: the pad's poll and its commands
 * (`usePageGamepadNavigation`), the ring on what it has in focus, the line
 * of its controls and the on-screen keyboard it types with. Mounted once,
 * by the app's global providers; it steps aside while the game has the pad.
 */
export default function GamepadPageNavigator(): ReactElement {
  usePageGamepadNavigation();
  useGamepadFocusRing("page");
  return (
    <>
      <GamepadPageHint />
      <OnScreenKeyboard />
    </>
  );
}
