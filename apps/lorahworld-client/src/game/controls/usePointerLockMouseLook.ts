"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import usePointerLockStore from "@/stores/usePointerLockStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import { isPlayerDead } from "@/game/hooks/usePlayerAlive";
import { PointerLockLookDeltaFilter } from "./PointerLockLookDeltaFilter";
import { registerGameCanvasForPointerLock } from "./game-canvas-pointer-lock";

/**
 * Pointer-locked mouse look for the game camera. Clicking the canvas locks
 * the pointer; while locked, mouse movement turns the camera orientation
 * store's yaw/pitch. Esc (handled natively by the browser) or opening the
 * game menu releases the lock. Must be mounted inside the R3F canvas.
 *
 * The view is frozen while `uid` (the controlled player) is dead: from the
 * death until the server respawns them, mouse movement turns nothing. The
 * lock itself is kept, so looking resumes on respawn without a re-click.
 *
 * With the touch controls on (`useTouchControlsStore`) taps never ask for
 * the lock — dragging the canvas looks instead (`useTouchLook`).
 */
export function usePointerLockMouseLook(uid: string): void {
  const canvas = useThree((state) => state.gl.domElement);
  const setLocked = usePointerLockStore((state) => state.setLocked);

  useEffect(() => {
    // Drops the spurious re-centering jump Chrome can report as the first
    // mousemove after the lock engages (see PointerLockLookDeltaFilter).
    const lookDeltaFilter = new PointerLockLookDeltaFilter();

    function isLocked(): boolean {
      return document.pointerLockElement === canvas;
    }

    function handleClick(event: MouseEvent): void {
      if (useGameMenuOpenStore.getState().open || isLocked()) {
        return;
      }
      // With the touch controls on, a tap on the canvas is the start of a
      // look (useTouchLook) and the action buttons swing: nothing to lock.
      // A mouse plugged into such a device still locks on its own clicks.
      if (
        useTouchControlsStore.getState().enabled &&
        (event as Partial<PointerEvent>).pointerType !== "mouse"
      ) {
        return;
      }
      // Browsers reject a re-lock too soon after an Esc release (and may
      // return a promise or throw depending on the engine); ignore the
      // failure and let the next click try again.
      try {
        const request: unknown = canvas.requestPointerLock();
        if (request instanceof Promise) {
          request.catch((): void => undefined);
        }
      } catch {
        // ignored
      }
    }

    function handleMouseMove(event: MouseEvent): void {
      // The filter runs before the death check so a lock engaged while dead
      // still spends its post-lock drop on the re-centering jump.
      if (
        !isLocked() ||
        !lookDeltaFilter.shouldApplyDelta() ||
        isPlayerDead(uid)
      ) {
        return;
      }
      useCameraOrientationStore
        .getState()
        .applyMouseLookDelta(
          event.movementX,
          event.movementY,
          useCameraViewModeStore.getState().mode,
        );
    }

    function handlePointerLockChange(): void {
      const locked: boolean = isLocked();
      if (locked) {
        lookDeltaFilter.onPointerLockEngaged();
      }
      setLocked(locked);
    }

    // The menu opens on Esc, which already releases the lock natively, but
    // it can also be opened while locked; release the pointer so the player
    // can click the menu controls.
    const unsubscribeMenu = useGameMenuOpenStore.subscribe((menu): void => {
      if (menu.open && isLocked()) {
        document.exitPointerLock();
      }
    });

    // So a dialog's last click can hand the mouse straight back (game-canvas-pointer-lock.ts)
    const unregisterCanvas = registerGameCanvasForPointerLock(canvas);
    canvas.addEventListener("click", handleClick);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("pointerlockchange", handlePointerLockChange);
    return () => {
      unregisterCanvas();
      unsubscribeMenu();
      canvas.removeEventListener("click", handleClick);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener(
        "pointerlockchange",
        handlePointerLockChange,
      );
      if (isLocked()) {
        document.exitPointerLock();
      }
      setLocked(false);
    };
  }, [canvas, setLocked, uid]);
}

export default usePointerLockMouseLook;
