// movement-intent.ts
//
// What the player wants their character to do this frame, whichever
// controls they hold: the keyboard's WASD / Space / Ctrl / Shift, the
// touch controls' stick and buttons and a gamepad's left stick and
// buttons all resolve to one MovementIntent, which useMovementControls
// turns into the wire input. Pure, so the key map, the stick mappings and
// the merge are unit tested.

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

/** What a gamepad holds right now (see `gamepad/gamepad-step.ts`, `useGamepadStore`). */
export interface IGamepadMovementInput {
  /** The left stick's push past its dead zone, or null while it rests. */
  stick: IJoystickVector | null;
  /** The jump button is held. */
  jump: boolean;
  /** The crouch toggle is on. */
  crouch: boolean;
  /** The sprint latch is on (the step keeps it to a stick pushing forward). */
  sprint: boolean;
}

export const IDLE_GAMEPAD_MOVEMENT_INPUT: IGamepadMovementInput = Object.freeze({
  stick: null,
  jump: false,
  crouch: false,
  sprint: false,
});

/**
 * A gamepad's intent: like the touch stick, a pushed left stick walks
 * "forward" along its own heading at full speed, but its rim is not a
 * sprint — a thumbstick spends its time pushed all the way — so sprinting
 * is the latch the stick's click sets.
 */
export function movementIntentFromGamepad(input: IGamepadMovementInput): MovementIntent {
  const walking: boolean = input.stick !== null;
  return {
    forward: walking,
    backward: false,
    left: false,
    right: false,
    jump: input.jump,
    crouch: input.crouch,
    sprint: walking && input.sprint,
    headingOffset: input.stick ? joystickHeadingOffset(input.stick) : 0,
  };
}

/** Whether the intent pushes the character anywhere on the ground. */
export function isMovementIntentWalking(intent: MovementIntent): boolean {
  return intent.forward || intent.backward || intent.left || intent.right;
}

/**
 * The keys and the sticks together (the touch stick, then a gamepad's).
 * The first stick pushed decides the direction (a stick's heading only
 * means anything with its own "forward", so direction sets are never
 * mixed); otherwise the keys do. Jump, crouch and sprint are held if any
 * source holds them.
 */
export function mergeMovementIntents(
  keyboard: MovementIntent,
  ...sticks: readonly MovementIntent[]
): MovementIntent {
  const direction: MovementIntent = sticks.find(isMovementIntentWalking) ?? keyboard;
  const sources: readonly MovementIntent[] = [keyboard, ...sticks];
  return {
    forward: direction.forward,
    backward: direction.backward,
    left: direction.left,
    right: direction.right,
    headingOffset: direction.headingOffset,
    jump: sources.some((source) => source.jump),
    crouch: sources.some((source) => source.crouch),
    sprint: sources.some((source) => source.sprint),
  };
}
