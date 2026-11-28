"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import useGamepadStore from "@/stores/useGamepadStore";
import useOnScreenKeyboardStore from "@/game/controls/gamepad/keyboard/useOnScreenKeyboardStore";
import { useHasGamepadPreviewSpin } from "@/game/controls/gamepad/page/gamepad-preview-spin";
import { resolveGamepadWording } from "@/game/controls/gamepad/gamepad-wording";

/**
 * Along the bottom of a page outside the game while a gamepad works it:
 * how the pad gets round the page, in the pad's own button names — and,
 * where there is a preview to turn (the character editor's), that the
 * right stick turns it. Not while the on-screen keyboard (it has its own)
 * is up, nor in the game (its HUD has its own).
 */
export default function GamepadPageHint(): ReactNode {
  const active: boolean = useGamepadStore((state) => state.active);
  const inGame: boolean = useGamepadStore((state) => state.gameClaims > 0);
  const family = useGamepadStore((state) => state.family);
  const typing: boolean = useOnScreenKeyboardStore((state) => state.field !== null);
  const spin: boolean = useHasGamepadPreviewSpin();

  if (!active || inGame || typing || typeof document === "undefined") {
    return null;
  }
  const text: string = resolveGamepadWording(
    "D-pad / left stick move · {confirm} select · {back} back · {tabs} tabs · right stick scrolls" +
      (spin ? " and turns the character" : ""),
    family,
  );
  return createPortal(
    <div
      data-testid="gamepad-page-hint"
      className="pointer-events-none fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 select-none rounded bg-black/75 px-3 py-1 text-center text-xs text-white/90"
    >
      {text}
    </div>,
    document.body,
  );
}
