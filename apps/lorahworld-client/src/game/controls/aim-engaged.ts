"use client";

import usePointerLockStore from "@/stores/usePointerLockStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useGamepadStore from "@/stores/useGamepadStore";

/**
 * Whether the game owns the player's aim right now — the one gate the
 * crosshair, the block preview, the target hints and every click action
 * ask before acting on what is under screen centre. With a mouse that is
 * the pointer lock (the first click on the canvas acquires it; until then
 * clicks are for the page). With the touch controls on there is no lock
 * to acquire: dragging the canvas turns the view and the action buttons
 * swing, so the aim is engaged for as long as the touch controls are —
 * and with a gamepad in use (its right stick turns the view, its triggers
 * swing), for as long as it is, until the mouse takes back over.
 */
export function isAimEngaged(): boolean {
  return (
    usePointerLockStore.getState().locked ||
    useTouchControlsStore.getState().enabled ||
    useGamepadStore.getState().active
  );
}

/** {@link isAimEngaged} as a hook: re-renders on the lock, the touch controls or the gamepad changing. */
export function useAimEngaged(): boolean {
  const locked: boolean = usePointerLockStore((state) => state.locked);
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  const gamepad: boolean = useGamepadStore((state) => state.active);
  return locked || touch || gamepad;
}

export default isAimEngaged;
