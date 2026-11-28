"use client";

import useGamepadStore from "@/stores/useGamepadStore";
import type { GamepadFamily } from "./gamepad-family";

/**
 * Whose button names the HUD's prompts use: the pad's family while a
 * gamepad is the input in use, null while the mouse or the touch controls
 * are (their own wording stands).
 */
export default function useActiveGamepadFamily(): GamepadFamily | null {
  const active: boolean = useGamepadStore((state) => state.active);
  const family: GamepadFamily = useGamepadStore((state) => state.family);
  return active ? family : null;
}
