// movement-intent.ts
//
// What the player wants their character to do this frame, whichever
// controls they hold: the keyboard's WASD / Space / Ctrl / Shift and the
// touch controls' stick and buttons both resolve to one MovementIntent,
// which useMovementControls turns into the wire input. Pure, so the key
// map, the stick mapping and the merge are unit tested.

import type { KeyboardState } from "./useKeyboardInput";
import {
  isJoystickEngaged,
  isJoystickSprinting,
  joystickHeadingOffset,
  type IJoystickVector,
} from "./virtual-joystick";

export interface MovementIntent {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  crouch: boolean;
  sprint: boolean;
  /**
   * Radians added to the camera yaw the movement is taken relative to. The
   * keys always push along the camera's own axes (0); an analog stick pushes
   * "forward" along its own heading instead, so any angle walks at full
   * speed rather than snapping to the eight key directions.
   */
  headingOffset: number;
}

export const IDLE_MOVEMENT_INTENT: MovementIntent = Object.freeze({
  forward: false,
  backward: false,
  left: false,
  right: false,
  jump: false,
  crouch: false,
  sprint: false,
  headingOffset: 0,
});

/** What the touch controls hold right now (see useTouchInputStore). */
export interface ITouchMovementInput {
  /** The stick's deflection, or null while no finger is on it. */
  stick: IJoystickVector | null;
  /** The jump button is held. */
  jump: boolean;
  /** The crouch toggle is on. */
  crouch: boolean;
}

/** The keyboard's movement keys: WASD or the arrows, Space, Ctrl or C, Shift. */
export function movementIntentFromKeys(keys: KeyboardState): MovementIntent {
  return {
    forward: !!(keys["w"] || keys["ArrowUp"]),
    backward: !!(keys["s"] || keys["ArrowDown"]),
    left: !!(keys["a"] || keys["ArrowLeft"]),
    right: !!(keys["d"] || keys["ArrowRight"]),
    jump: !!(keys[" "] || keys["Space"]),
    // Crouch is held, not toggled: either Control key or C
    crouch: !!(
      keys["control"] ||
      keys["ControlLeft"] ||
      keys["ControlRight"] ||
      keys["c"]
    ),
    // Sprint is held too: either Shift key
    sprint: !!(keys["shift"] || keys["ShiftLeft"] || keys["ShiftRight"]),
    headingOffset: 0,
  };
}

/**
 * The touch controls' intent: a stick pushed past its dead zone walks
 * "forward" along the stick's heading (so the character goes exactly where
 * the thumb points), sprinting when pushed to the rim; the buttons jump and
 * crouch.
 */
export function movementIntentFromTouch(input: ITouchMovementInput): MovementIntent {
  const engaged: boolean = isJoystickEngaged(input.stick);
  return {
    forward: engaged,
    backward: false,
    left: false,
    right: false,
    jump: input.jump,
    crouch: input.crouch,
    sprint: engaged && isJoystickSprinting(input.stick),
    headingOffset: engaged && input.stick ? joystickHeadingOffset(input.stick) : 0,
  };
}

/** Whether the intent pushes the character anywhere on the ground. */
export function isMovementIntentWalking(intent: MovementIntent): boolean {
  return intent.forward || intent.backward || intent.left || intent.right;
}

/**
 * Keys and touch together. The stick, when pushed, decides the direction
 * (its heading only means anything with its own "forward", so the two
 * direction sets are never mixed); otherwise the keys do. Jump, crouch and
 * sprint are held if either holds them.
 */
export function mergeMovementIntents(
  keyboard: MovementIntent,
  touch: MovementIntent,
): MovementIntent {
  const direction: MovementIntent = isMovementIntentWalking(touch) ? touch : keyboard;
  return {
    forward: direction.forward,
    backward: direction.backward,
    left: direction.left,
    right: direction.right,
    headingOffset: direction.headingOffset,
    jump: keyboard.jump || touch.jump,
    crouch: keyboard.crouch || touch.crouch,
    sprint: keyboard.sprint || touch.sprint,
  };
}
