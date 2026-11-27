"use client";

// game-canvas-pointer-lock.ts
//
// Taking the pointer lock back for the game canvas from outside it: when a
// conversation with an NPC ends on a reply the player clicked, the mouse
// goes straight back to looking around (the click is the user gesture the
// browser asks for), instead of waiting for another click on the canvas.
// The canvas registers itself (usePointerLockMouseLook).

import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useGamepadStore from "@/stores/useGamepadStore";

let gameCanvas: HTMLCanvasElement | null = null;

/** The game canvas, while it is mounted; returns the unregister. */
export function registerGameCanvasForPointerLock(canvas: HTMLCanvasElement): () => void {
  gameCanvas = canvas;
  return (): void => {
    if (gameCanvas === canvas) {
      gameCanvas = null;
    }
  };
}

/**
 * Lock the pointer to the game canvas — not with the touch controls or
 * while a gamepad plays (neither looks with the mouse), nor when it is
 * locked.
 */
export function requestGamePointerLock(): void {
  const canvas: HTMLCanvasElement | null = gameCanvas;
  if (
    !canvas ||
    typeof document === "undefined" ||
    document.pointerLockElement === canvas ||
    useTouchControlsStore.getState().enabled ||
    useGamepadStore.getState().active
  ) {
    return;
  }
  // Browsers may refuse (and return a rejected promise, or throw)
  try {
    const request: unknown = canvas.requestPointerLock();
    if (request instanceof Promise) {
      request.catch((): void => undefined);
    }
  } catch {
    // ignored: the next click on the canvas locks it
  }
}
