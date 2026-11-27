"use client";

import { useEffect } from "react";
import useGamepadStore from "@/stores/useGamepadStore";

/** The attribute `app/gamepad-focus.css` draws the ring for. */
export const GAMEPAD_FOCUS_ATTRIBUTE = "data-gamepad-focus" as const satisfies string;

/** Whether `element` is a control in a menu: in a dialog or a select's open list. */
function isInMenu(element: Element): boolean {
  return element.closest('[role="dialog"], [role="listbox"]') !== null;
}

/**
 * While a gamepad plays, rings the control in focus in a menu — wherever
 * the focus came from: the pad's moves, the dialog focusing its first
 * control as it opens, a select handing it back — since a browser may not
 * show `:focus-visible` for focus a pad moved. The ring goes when the pad
 * hands over to the mouse. Mounted once, by the HUD.
 */
export default function useGamepadFocusRing(): void {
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
      ring(
        useGamepadStore.getState().active && active && active !== document.body && isInMenu(active)
          ? active
          : null,
      );
    }

    // focusout fires before the next focusin: let the focus land first
    function onFocusOut(): void {
      queueMicrotask(update);
    }

    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onFocusOut);
    const unsubscribe = useGamepadStore.subscribe((state, previous): void => {
      if (state.active !== previous.active) {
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
  }, []);
}
