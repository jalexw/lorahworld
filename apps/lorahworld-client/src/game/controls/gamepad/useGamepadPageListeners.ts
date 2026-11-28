"use client";

import { useEffect, type MutableRefObject } from "react";
import useGamepadStore from "@/stores/useGamepadStore";
import { INITIAL_GAMEPAD_STATE, releasedGamepadState, type IGamepadState } from "./gamepad-step";
import { gamepadGameActions } from "./gamepad-game-actions";

/** Mouse travel (CSS px) that hands the controls back to the mouse. */
export const MOUSE_TAKEOVER_PIXELS = 48 as const satisfies number;

export interface IGamepadPollRefs {
  /** The step's state, carried frame to frame by the poll. */
  stateRef: MutableRefObject<IGamepadState>;
  /** The pad the poll read last frame. */
  padIndexRef: MutableRefObject<number | null>;
  /** Mouse travel since the pad was last used. */
  mouseTravelRef: MutableRefObject<number>;
}

/** Let the attack hand go if the pad holds it down. */
export function releaseGamepadHands(stateRef: MutableRefObject<IGamepadState>): void {
  if (stateRef.current.primary) {
    gamepadGameActions().releasePrimary();
  }
}

/**
 * What the gamepad's poll hears from the page rather than the pad: losing
 * focus or the page being hidden lets go of everything it held (the
 * browser stops reporting the pad, so its releases go unseen); the mouse
 * moving `MOUSE_TAKEOVER_PIXELS` or clicking takes the controls back (the
 * pad stops engaging the aim until it is used again); and, while the pad
 * plays, no cursor over the world — dialogs are portaled outside the
 * canvas and keep theirs. Unmounting forgets the pad.
 */
export default function useGamepadPageListeners(
  canvas: HTMLCanvasElement,
  { stateRef, padIndexRef, mouseTravelRef }: IGamepadPollRefs,
): void {
  useEffect(() => {
    function release(): void {
      releaseGamepadHands(stateRef);
      stateRef.current = releasedGamepadState(stateRef.current);
      useGamepadStore.getState().release();
    }

    function handleVisibilityChange(): void {
      if (document.visibilityState === "hidden") {
        release();
      }
    }

    function handleMouseMove(event: MouseEvent): void {
      if (!useGamepadStore.getState().active) {
        return;
      }
      mouseTravelRef.current += Math.abs(event.movementX) + Math.abs(event.movementY);
      if (mouseTravelRef.current >= MOUSE_TAKEOVER_PIXELS) {
        mouseTravelRef.current = 0;
        useGamepadStore.getState().setActive(false);
      }
    }

    function handlePointerDown(event: PointerEvent): void {
      if (event.pointerType === "mouse") {
        useGamepadStore.getState().setActive(false);
      }
    }

    const previousCursor: string = canvas.style.cursor;
    function applyCursor(active: boolean): void {
      canvas.style.cursor = active ? "none" : previousCursor;
    }
    applyCursor(useGamepadStore.getState().active);
    const unsubscribeCursor = useGamepadStore.subscribe((state, previous): void => {
      if (state.active !== previous.active) {
        applyCursor(state.active);
      }
    });

    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("pointerdown", handlePointerDown, true);
      unsubscribeCursor();
      canvas.style.cursor = previousCursor;
      releaseGamepadHands(stateRef);
      stateRef.current = INITIAL_GAMEPAD_STATE;
      padIndexRef.current = null;
      useGamepadStore.getState().disconnect();
    };
  }, [canvas, stateRef, padIndexRef, mouseTravelRef]);
}
