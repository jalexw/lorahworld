"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import { isPlayerDead } from "@/game/hooks/usePlayerAlive";
import { TOUCH_LOOK_SENSITIVITY } from "@/lib/CameraSettings";

/** Pointer types a finger-style drag on the canvas comes from. */
function isTouchLikePointer(event: PointerEvent): boolean {
  return event.pointerType === "touch" || event.pointerType === "pen";
}

/**
 * Drag-to-look for the touch controls: a finger dragged across the canvas
 * — anywhere the HUD's own controls are not — turns the camera orientation
 * store's yaw and pitch, the way pointer-locked mouse movement does (at
 * `TOUCH_LOOK_SENSITIVITY`). One finger looks at a time: the first to land
 * on the canvas, captured until it lifts, while any other is ignored (the
 * other thumb rides the joystick, which is its own element and never
 * arrives here). The view is frozen while `uid` (the controlled player)
 * is dead, as with the mouse. Only active while the touch controls are on
 * — with a mouse, a click on the canvas acquires the pointer lock instead
 * — and must be mounted inside the R3F canvas.
 */
export function useTouchLook(uid: string): void {
  const canvas = useThree((state) => state.gl.domElement);
  const enabled: boolean = useTouchControlsStore((state) => state.enabled);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let lookPointerId: number | null = null;
    let lastX: number = 0;
    let lastY: number = 0;

    // The browser must not pan, pinch or double-tap-zoom the page over the
    // game: every touch on the canvas is the game's.
    const previousTouchAction: string = canvas.style.touchAction;
    canvas.style.touchAction = "none";

    function onPointerDown(event: PointerEvent): void {
      if (!isTouchLikePointer(event) || lookPointerId !== null) {
        return;
      }
      lookPointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety: without it the drag still follows while the
        // finger stays over the canvas.
      }
      // No compatibility mouse events (which would read as clicks), no
      // focus change, no text selection from a long press
      event.preventDefault();
    }

    function onPointerMove(event: PointerEvent): void {
      if (event.pointerId !== lookPointerId) {
        return;
      }
      const deltaX: number = event.clientX - lastX;
      const deltaY: number = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      if (isPlayerDead(uid)) {
        return;
      }
      useCameraOrientationStore
        .getState()
        .applyMouseLookDelta(
          deltaX,
          deltaY,
          useCameraViewModeStore.getState().mode,
          TOUCH_LOOK_SENSITIVITY,
        );
    }

    function onPointerEnd(event: PointerEvent): void {
      if (event.pointerId !== lookPointerId) {
        return;
      }
      lookPointerId = null;
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Already released
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerEnd);
    canvas.addEventListener("pointercancel", onPointerEnd);
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
      canvas.style.touchAction = previousTouchAction;
    };
  }, [canvas, enabled, uid]);
}

export default useTouchLook;
