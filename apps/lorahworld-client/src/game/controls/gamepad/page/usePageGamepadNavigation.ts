"use client";

import { useEffect } from "react";
import useGamepadStore from "@/stores/useGamepadStore";
import readGamepads from "../read-gamepads";
import { hasDeliberateInput, pickActiveGamepad } from "../gamepad-active-pad";
import { gamepadFamilyFromId } from "../gamepad-family";
import { MOUSE_TAKEOVER_PIXELS } from "../useGamepadPageListeners";
import useOnScreenKeyboardStore from "../keyboard/useOnScreenKeyboardStore";
import {
  INITIAL_PAGE_GAMEPAD_STATE,
  resumedPageGamepadState,
  stepPageGamepad,
  type IPageGamepadState,
} from "./page-gamepad-step";
import { runPageGamepadCommand } from "./run-page-gamepad-command";

/** The most frame time one step may take (a stalled tab must not scroll a page away). */
const MAX_FRAME_SECONDS = 0.1 as const satisfies number;

/**
 * The pad on the pages outside the game — the title screen, the lobby, the
 * character editor, the wiki: each animation frame, while the game's own
 * poll does not have the pad (`useGamepadStore.gameClaims`), reads the pad
 * in use, steps it (`stepPageGamepad`) and carries the commands out
 * (`runPageGamepadCommand`). Picking the pad up — on the first frame it is
 * seen, on coming back from the game or the page being hidden — nothing
 * already held counts as a press. The mouse moving or clicking hands the
 * page back to it. Mounted once, for the whole app (`GamepadPageNavigator`).
 */
export default function usePageGamepadNavigation(): void {
  useEffect(() => {
    let frame: number = 0;
    let state: IPageGamepadState = INITIAL_PAGE_GAMEPAD_STATE;
    let padIndex: number | null = null;
    let lastTime: number | null = null;
    let resume: boolean = true;
    let mouseTravel: number = 0;

    function tick(now: number): void {
      frame = requestAnimationFrame(tick);
      const deltaSeconds: number =
        lastTime === null ? 0 : Math.min(Math.max((now - lastTime) / 1000, 0), MAX_FRAME_SECONDS);
      lastTime = now;
      const store = useGamepadStore.getState();
      if (store.gameClaims > 0) {
        // The game reads the pad itself
        resume = true;
        padIndex = null;
        return;
      }
      const current = pickActiveGamepad(readGamepads(), padIndex);
      if (!current) {
        if (padIndex !== null) {
          padIndex = null;
          state = INITIAL_PAGE_GAMEPAD_STATE;
          store.disconnect();
          useOnScreenKeyboardStore.getState().close();
        }
        return;
      }
      padIndex = current.pad.index;
      store.setConnected(gamepadFamilyFromId(current.pad.id));
      if (hasDeliberateInput(current.snapshot)) {
        mouseTravel = 0;
        store.setActive(true);
      }
      if (resume) {
        resume = false;
        state = resumedPageGamepadState(current.snapshot);
        return;
      }
      const step = stepPageGamepad(
        state,
        current.snapshot,
        useOnScreenKeyboardStore.getState().field !== null,
        deltaSeconds,
      );
      state = step.state;
      for (const command of step.commands) {
        runPageGamepadCommand(command);
      }
    }

    function handleMouseMove(event: MouseEvent): void {
      const store = useGamepadStore.getState();
      if (!store.active || store.gameClaims > 0) {
        return;
      }
      mouseTravel += Math.abs(event.movementX) + Math.abs(event.movementY);
      if (mouseTravel >= MOUSE_TAKEOVER_PIXELS) {
        mouseTravel = 0;
        store.setActive(false);
      }
    }

    function handlePointerDown(event: PointerEvent): void {
      const store = useGamepadStore.getState();
      if (event.pointerType === "mouse" && store.gameClaims === 0) {
        store.setActive(false);
      }
    }

    function handleHidden(): void {
      if (document.visibilityState === "hidden") {
        resume = true;
      }
    }

    frame = requestAnimationFrame(tick);
    document.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("visibilitychange", handleHidden);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("visibilitychange", handleHidden);
    };
  }, []);
}
