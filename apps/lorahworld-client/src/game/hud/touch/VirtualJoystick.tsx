"use client";

import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from "react";
import { cn } from "@schemavaults/ui";
import useTouchInputStore from "@/stores/useTouchInputStore";
import {
  isJoystickSprinting,
  joystickKnobOffset,
  joystickVectorFromPointer,
  type IScreenPoint,
} from "@/game/controls/virtual-joystick";

/** The stick's travel: the knob reaches the rim this far from the centre. */
export const JOYSTICK_RADIUS_PX = 56 as const satisfies number;
/** The knob's diameter. */
const KNOB_SIZE_PX = 48 as const satisfies number;
/** The touch target around the ring, so a thumb landing a little off still grabs it. */
const HIT_AREA_PX = 160 as const satisfies number;

/**
 * The movement stick of the touch controls, bottom-left: a ring with a
 * knob the thumb drags. The knob follows the finger up to the rim (the
 * stick's deflection is `joystickVectorFromPointer`), writes the deflection
 * to `useTouchInputStore` — read by the game loop every frame — and lets go
 * when the finger lifts. Pushed out to the rim the ring lights up: that is
 * a sprint (see `isJoystickSprinting`). The finger is captured, so a thumb
 * wandering off the ring keeps steering; the knob is moved straight on the
 * DOM, so a drag re-renders nothing.
 */
export default function VirtualJoystick(): ReactElement {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<IScreenPoint>({ x: 0, y: 0 });

  // Unmounting (the touch controls turning off, leaving the game) lets go
  useEffect(
    () => (): void => {
      useTouchInputStore.getState().setStick(null);
    },
    [],
  );

  function placeKnob(x: number, y: number): void {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  function steer(event: ReactPointerEvent<HTMLDivElement>): void {
    const vector = joystickVectorFromPointer(
      centerRef.current,
      { x: event.clientX, y: event.clientY },
      JOYSTICK_RADIUS_PX,
    );
    const offset = joystickKnobOffset(vector, JOYSTICK_RADIUS_PX);
    placeKnob(offset.x, offset.y);
    if (baseRef.current) {
      baseRef.current.dataset.sprinting = String(isJoystickSprinting(vector));
    }
    useTouchInputStore.getState().setStick(vector);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    if (pointerIdRef.current !== null) {
      return; // one thumb steers; a second finger is ignored
    }
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a nicety; the drag still follows while the finger stays on
    }
    const ring = baseRef.current?.getBoundingClientRect();
    if (ring) {
      centerRef.current = {
        x: ring.left + ring.width / 2,
        y: ring.top + ring.height / 2,
      };
    }
    useTouchInputStore.getState().markInteracted();
    steer(event);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    if (event.pointerId !== pointerIdRef.current) {
      return;
    }
    steer(event);
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>): void {
    if (event.pointerId !== pointerIdRef.current) {
      return;
    }
    pointerIdRef.current = null;
    placeKnob(0, 0);
    if (baseRef.current) {
      baseRef.current.dataset.sprinting = "false";
    }
    useTouchInputStore.getState().setStick(null);
  }

  return (
    <div
      role="slider"
      aria-label="Movement stick"
      aria-valuetext="Drag to walk; push to the rim to sprint"
      aria-valuenow={0}
      tabIndex={-1}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onContextMenu={(event): void => {
        event.preventDefault();
      }}
      className={cn(
        "pointer-events-auto absolute z-10 flex touch-none select-none items-center justify-center",
        "left-[max(0.75rem,env(safe-area-inset-left))]",
        "bottom-[max(4rem,calc(env(safe-area-inset-bottom)+4rem))]",
      )}
      style={{ width: HIT_AREA_PX, height: HIT_AREA_PX }}
    >
      <div
        ref={baseRef}
        data-sprinting="false"
        className={cn(
          "relative flex items-center justify-center rounded-full border-2 border-white/40 bg-black/30 backdrop-blur-sm transition-colors",
          "data-[sprinting=true]:border-amber-300 data-[sprinting=true]:bg-amber-400/20",
        )}
        style={{ width: JOYSTICK_RADIUS_PX * 2, height: JOYSTICK_RADIUS_PX * 2 }}
      >
        <div
          ref={knobRef}
          className="rounded-full border-2 border-white/70 bg-white/30 shadow-[0_2px_6px_rgba(0,0,0,0.5)] will-change-transform"
          style={{ width: KNOB_SIZE_PX, height: KNOB_SIZE_PX }}
        />
      </div>
    </div>
  );
}
