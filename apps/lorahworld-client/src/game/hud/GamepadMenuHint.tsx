"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import {
  readOpenMenuDialog,
  subscribeMenuDialogs,
  type MenuDialogId,
} from "@/stores/menu-dialogs";
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import { resolveGamepadWording } from "@/game/controls/gamepad/gamepad-wording";

/** The menu dialog open, re-read whenever one opens or closes. */
function useOpenMenuDialog(): MenuDialogId | null {
  const [open, setOpen] = useState<MenuDialogId | null>(readOpenMenuDialog);
  useEffect(() => {
    const update = (): void => setOpen(readOpenMenuDialog());
    update();
    return subscribeMenuDialogs(update);
  }, []);
  return open;
}

/**
 * Along the bottom of the screen, over the game menu or a menu dialog
 * while a gamepad plays: how the pad works a menu, in the pad's own button
 * names. Portaled above the dialogs' overlay; not over a conversation,
 * whose panel says its own.
 */
export default function GamepadMenuHint(): ReactNode {
  const gamepad = useActiveGamepadFamily();
  const gameMenuOpen: boolean = useGameMenuOpenStore((state) => state.open);
  const dialog: MenuDialogId | null = useOpenMenuDialog();

  if (!gamepad || (!gameMenuOpen && (dialog === null || dialog === "npcDialog"))) {
    return null;
  }
  return createPortal(
    <div
      data-testid="gamepad-menu-hint"
      className="pointer-events-none fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 select-none rounded bg-black/70 px-3 py-1 text-center text-xs text-white/90"
    >
      {resolveGamepadWording(
        "D-pad / left stick move · right stick scrolls · {confirm} select · {back} back · {tabs} tabs · {close} closes",
        gamepad,
      )}
    </div>,
    document.body,
  );
}
