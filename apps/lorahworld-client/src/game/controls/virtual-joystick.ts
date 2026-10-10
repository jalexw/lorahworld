// virtual-joystick.ts
//
// The arithmetic of the touch controls' movement stick: where the knob sits
// for a finger, how hard it is pushed, which way, and when a push counts as
// a sprint. Pure, so the stick's feel is unit tested; VirtualJoystick.tsx
// only tracks the pointer and draws the result.

export interface IScreenPoint {
  x: number;
  y: number;
}

/**
 * The stick's deflection: `x` to the right, `y` up the screen (= forward),
 * each in [-1, 1] and the pair never longer than 1.
 */
export interface IJoystickVector {
  x: number;
  y: number;
}

/** Pushes shorter than this fraction of the radius are a resting thumb. */
export const JOYSTICK_DEAD_ZONE = 0.2 as const satisfies number;

/**
 * Pushed out this far (to the rim) the stick asks to sprint, as holding
 * Shift does on a keyboard; a lighter push walks.
 */
export const JOYSTICK_SPRINT_THRESHOLD = 0.9 as const satisfies number;

/**
 * The knob's deflection for a finger at `point` on a stick centred on
 * `center` with the given radius, clamped to the rim.
 */
export function joystickVectorFromPointer(
  center: IScreenPoint,
  point: IScreenPoint,
  radius: number,
): IJoystickVector {
  if (!(radius > 0)) {
    return { x: 0, y: 0 };
  }
  const x: number = (point.x - center.x) / radius;
  // Screen y grows downward; the stick's y is forward (up the screen)
  const y: number = (center.y - point.y) / radius;
  const length: number = Math.hypot(x, y);
  if (length <= 1) {
    return { x, y };
  }
  return { x: x / length, y: y / length };
}

/** How far the stick is pushed, 0 at rest to 1 at the rim. */
export function joystickMagnitude(vector: IJoystickVector): number {
  return Math.min(1, Math.hypot(vector.x, vector.y));
}

/** Whether the push is past the dead zone, so the player means to move. */
export function isJoystickEngaged(vector: IJoystickVector | null): boolean {
  return vector !== null && joystickMagnitude(vector) >= JOYSTICK_DEAD_ZONE;
}

/**
 * Whether the push asks to sprint: out at the rim, and in the forward half
 * — a keyboard sprints while pushing forward too (strafing allowed, never
 * while backpedalling).
 */
export function isJoystickSprinting(vector: IJoystickVector | null): boolean {
  return (
    vector !== null &&
    vector.y > 0 &&
    joystickMagnitude(vector) >= JOYSTICK_SPRINT_THRESHOLD
  );
}

/**
 * The stick's heading relative to straight ahead, in radians, in the game's
 * yaw convention — where turning right *decreases* the yaw (forward is
 * (sin yaw, cos yaw), and mouse look turns right by subtracting). A stick
 * pushed straight up is 0, pushed right is -π/2, pulled back is ±π. Added
 * to the camera yaw, it is the heading the input's "forward" walks along.
 */
export function joystickHeadingOffset(vector: IJoystickVector): number {
  if (joystickMagnitude(vector) === 0) {
    return 0;
  }
  return -Math.atan2(vector.x, vector.y);
}

/** Where to draw the knob: the deflection in CSS pixels, screen-down positive. */
export function joystickKnobOffset(
  vector: IJoystickVector,
  radius: number,
): IScreenPoint {
  return { x: vector.x * radius, y: -vector.y * radius };
}
