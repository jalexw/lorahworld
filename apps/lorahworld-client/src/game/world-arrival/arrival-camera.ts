// arrival-camera.ts
//
// The camera's swoop into the world: from a high shot behind and above the
// character, swung a little way round them, down into the player's own
// view — third person or first. It is a blend of offsets from the boom's
// anchor (the middle of the head): the height comes down a little ahead of
// the approach, so the camera dives and then glides in, while what is left
// of the swing unwinds. The view starts on the character and hands over to
// the player's aim as it lands (watching them from a little over their
// heads, so the land and the horizon are in the shot), so it ends exactly on the placement the
// player would have had. It is placed *before* the camera collision
// (`clearCameraPlacement`), which keeps the whole swoop out of the walls
// and the rock. Pure.

import Position from "@/lib/Position";
import type { CameraPlacement } from "@/lib/CameraPosition";
import type { CameraViewMode } from "@/lib/CameraSettings";

/** How far behind the character the high shot starts (horizontally), and how far over their eyes. */
export const ARRIVAL_CAMERA_START_DISTANCE = 16 as const satisfies number;
export const ARRIVAL_CAMERA_START_RISE = 10 as const satisfies number;

/**
 * How far over the character the view is raised while it watches them
 * (radians): they sit low in the frame with the land and the horizon over
 * them, rather than the shot looking down on the top of their head.
 */
export const ARRIVAL_CAMERA_LOOK_LIFT_RADIANS = 0.22 as const satisfies number;

/** How far round the character the swoop starts (radians), unwinding as it comes down. */
export const ARRIVAL_CAMERA_ORBIT_RADIANS = 0.8 as const satisfies number;

/**
 * How early in the swoop the height comes down: an exponent under 1 brings
 * it down sooner (into third person: the camera dives, then glides in
 * behind the character), over 1 later (into first person: it comes in over
 * the head, the head kept below the view, and drops into the eyes last —
 * rather than flying in through the back of the head at eye level).
 */
const THIRD_PERSON_DESCENT = 0.75;
const FIRST_PERSON_DESCENT = 2;

/**
 * The view looks at the character until this share of the swoop, and has
 * handed over to the player's aim by its end.
 */
const LOOK_HANDOVER_FROM = 0.45;

/** Within this range of the head the view stops looking at it (it would look back at itself). */
const LOOK_AT_CHARACTER_NEAR = 1;
const LOOK_AT_CHARACTER_FAR = 3;

export interface IArrivalCameraInputs {
  /** The player's own placement this frame (`calculateCameraPosition`), before the collision. */
  settled: CameraPlacement;
  /** The boom's anchor (`getCameraBoomAnchor`): the middle of the head at eye level. */
  anchor: Position;
  /** The camera's yaw (0 faces +z): the high shot starts behind it. */
  yaw: number;
  /** How far the swoop has come, 0 to 1 (unshaped: the easing is here). */
  progress: number;
  /**
   * The view it lands in. Into first person the view looks along the
   * player's aim all the way down instead of watching the character, whose
   * head would otherwise fill the frame on the last of the approach.
   */
  mode: CameraViewMode;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(from: number, to: number, value: number): number {
  const t: number = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

function smootherstep(value: number): number {
  const t: number = clamp01(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** The view watching the character from `position`: toward them, raised by the look lift (unit). */
export function watchDirection(position: Position, anchor: Position): Position {
  const x: number = anchor.x - position.x;
  const y: number = anchor.y - position.y;
  const z: number = anchor.z - position.z;
  const across: number = Math.hypot(x, z);
  if (across < 1e-6) {
    return new Position(x, y, z).normalize() as Position;
  }
  const pitch: number = Math.atan2(y, across) + ARRIVAL_CAMERA_LOOK_LIFT_RADIANS;
  return new Position((x / across) * Math.cos(pitch), Math.sin(pitch), (z / across) * Math.cos(pitch));
}

/** Where the high shot starts, as an offset from the anchor (before the swing round). */
export function arrivalCameraStartOffset(yaw: number): Position {
  return new Position(
    -Math.sin(yaw) * ARRIVAL_CAMERA_START_DISTANCE,
    ARRIVAL_CAMERA_START_RISE,
    -Math.cos(yaw) * ARRIVAL_CAMERA_START_DISTANCE,
  );
}

/** The camera placement `progress` of the way down the swoop. */
export function placeArrivalCamera({ settled, anchor, yaw, progress, mode }: IArrivalCameraInputs): CameraPlacement {
  if (progress >= 1) {
    return settled;
  }
  const firstPerson: boolean = mode === "first_person";
  const p: number = clamp01(progress);
  const across: number = smootherstep(p);
  const down: number = smootherstep(p ** (firstPerson ? FIRST_PERSON_DESCENT : THIRD_PERSON_DESCENT));

  // Blend the high shot's offset into the settled one ...
  const start: Position = arrivalCameraStartOffset(yaw);
  const endX: number = settled.position.x - anchor.x;
  const endY: number = settled.position.y - anchor.y;
  const endZ: number = settled.position.z - anchor.z;
  const blendX: number = start.x + (endX - start.x) * across;
  const blendY: number = start.y + (endY - start.y) * down;
  const blendZ: number = start.z + (endZ - start.z) * across;
  // ... swung round the anchor by what is left of the orbit
  const swing: number = ARRIVAL_CAMERA_ORBIT_RADIANS * (1 - across);
  const cos: number = Math.cos(swing);
  const sin: number = Math.sin(swing);
  const position = new Position(
    anchor.x + blendX * cos + blendZ * sin,
    anchor.y + blendY,
    anchor.z - blendX * sin + blendZ * cos,
  );

  // Look at the character, handing over to the player's aim
  const lookX: number = settled.lookTarget.x - settled.position.x;
  const lookY: number = settled.lookTarget.y - settled.position.y;
  const lookZ: number = settled.lookTarget.z - settled.position.z;
  const lookLength: number = Math.hypot(lookX, lookY, lookZ);
  if (lookLength < 1e-6) {
    return { position, lookTarget: settled.lookTarget };
  }
  const toLength: number = position.distanceTo(anchor);
  const watched: Position = watchDirection(position, anchor);
  const toX: number = watched.x * toLength;
  const toY: number = watched.y * toLength;
  const toZ: number = watched.z * toLength;
  const watch: number =
    firstPerson || toLength < 1e-6
      ? 0
      : (1 - smoothstep(LOOK_HANDOVER_FROM, 1, p)) *
        smoothstep(LOOK_AT_CHARACTER_NEAR, LOOK_AT_CHARACTER_FAR, toLength);
  let dirX: number = lookX / lookLength;
  let dirY: number = lookY / lookLength;
  let dirZ: number = lookZ / lookLength;
  if (watch > 0) {
    dirX += (toX / toLength - dirX) * watch;
    dirY += (toY / toLength - dirY) * watch;
    dirZ += (toZ / toLength - dirZ) * watch;
    const length: number = Math.hypot(dirX, dirY, dirZ);
    if (length < 1e-6) {
      // Looking straight back at the aim: keep the aim
      dirX = lookX / lookLength;
      dirY = lookY / lookLength;
      dirZ = lookZ / lookLength;
    } else {
      dirX /= length;
      dirY /= length;
      dirZ /= length;
    }
  }
  return {
    position,
    lookTarget: new Position(
      position.x + dirX * lookLength,
      position.y + dirY * lookLength,
      position.z + dirZ * lookLength,
    ),
  };
}

/**
 * How the swoop is kept out of the world. Whatever view it lands in, the
 * camera is a long way out on its way down, so it is cleared as the
 * third-person boom is — the bundle of rays and the wider margin — and,
 * landing in first person, the boom's elbow over the head shrinks away as
 * it comes in, so the last of the swoop meets the first-person view
 * without a step.
 */
export function arrivalCameraClearance(
  mode: CameraViewMode,
  progress: number,
  pivotRise: number,
): { mode: CameraViewMode; pivotRise: number } {
  if (progress >= 1) {
    return { mode, pivotRise };
  }
  return {
    mode: "third_person",
    pivotRise: mode === "first_person" ? pivotRise * (1 - clamp01(progress)) : pivotRise,
  };
}

/** How far below its place the first-person held item waits while the camera comes down. */
export const ARRIVAL_VIEW_MODEL_DROP = 0.6 as const satisfies number;

/**
 * How far the first-person held item has risen into view, 0 (out of sight
 * below the frame) to 1 (in place): it comes up as the camera lands at the
 * eyes, rather than floating in front of the swoop.
 */
export function arrivalViewModelRise(progress: number): number {
  return smoothstep(0.88, 1, progress);
}
