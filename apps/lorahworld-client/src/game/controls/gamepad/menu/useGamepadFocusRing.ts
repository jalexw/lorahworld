"use client";

import { useEffect } from "react";
import useGamepadStore, { type IGamepadStore } from "@/stores/useGamepadStore";

/** The attribute `app/gamepad-focus.css` draws the ring for. */
export const GAMEPAD_FOCUS_ATTRIBUTE = "data-gamepad-focus" as const satisfies string;

/**
 * Where the ring is drawn: in the game, only on a menu's controls (in a
 * dialog or a select's open list — the world has no focus to show); on the
 * pages outside it, on whatever has the focus.
 */
export type GamepadFocusRingScope = "game" | "page";

function isInMenu(element: Element): boolean {
  return element.closest('[role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"]') !== null;
}

/** Whether the pad that `scope` serves is the input in use. */
function isRingShown(state: IGamepadStore, scope: GamepadFocusRingScope): boolean {
  return state.active && (scope === "game" ? state.gameClaims > 0 : state.gameClaims === 0);
}

/**
 * While a gamepad plays, rings the control in focus — wherever the focus
 * came from: the pad's moves, a dialog focusing its first control as it
 * opens, a select handing it back — since a browser may not show
 * `:focus-visible` for focus a pad moved. The ring goes when the pad hands
 * over to the mouse, or to the other side (the game has the pad while its
 * canvas is up). Mounted by the HUD (`"game"`) and once for the pages
 * (`"page"`, `GamepadPageNavigator`).
 */
export default function useGamepadFocusRing(scope: GamepadFocusRingScope = "game"): void {
  useEffect(() => {
    let ringed: Element | null = null;

    function ring(element: Element | null): void {
      if (element === ringed) {
        return;
      }
      ringed?.removeAttribute(GAMEPAD_FOCUS_ATTRIBUTE);
      ringed = element;
      ringed?.setAttribute(GAMEPAD_FOCUS_ATTRIBUTE, "");
    }

    function update(): void {
      const active: Element | null = document.activeElement;
      const shown: boolean =
        isRingShown(useGamepadStore.getState(), scope) &&
        active !== null &&
        active !== document.body &&
        (scope === "page" || isInMenu(active));
      ring(shown ? active : null);
    }

    // focusout fires before the next focusin: let the focus land first
    function onFocusOut(): void {
      queueMicrotask(update);
    }

    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onFocusOut);
    const unsubscribe = useGamepadStore.subscribe((state, previous): void => {
      if (isRingShown(state, scope) !== isRingShown(previous, scope)) {
        update();
      }
    });
    update();
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
      unsubscribe();
      ring(null);
    };
  }, [scope]);
}
