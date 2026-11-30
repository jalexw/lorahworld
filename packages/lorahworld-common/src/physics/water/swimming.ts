// swimming.ts
//
// Swimming: open water deeper than a body can stand in with its head clear
// of the surface holds the body up. Afloat it lies with
// SWIM_FLOAT_SUBMERSION of its height under the water — the waterline at
// the neck, the eyes clear — and treads water there. It swims along at
// SWIM_SPEED_MULTIPLIER of the walking speed (a sprint is a quicker crawl,
// paid for in stamina like a run), kicks up higher in the water holding
// jump and dives holding crouch — a swimmer never crouches — floating back
// up when it lets go. Against a bank no higher than about a block over the
// water, jump and a push toward it haul the body out
// (`isClimbingOutOfWater`). Where the water is shallower than the float
// depth a body stands on the bottom and wades (`water-movement.ts`).
// The server's simulation and client prediction both step through here.

import { bodySupportHeight, isBodyObstructed } from "../collision/body-contacts";
import type { ICollisionBox } from "../collision/PlayerCollisionBody";
import type { IWorldCollision } from "../collision/WorldCollision";

/**
 * The fraction of a body's height under the water while it floats: the
 * waterline at the neck, a little under the eyes of every rig (theirs sit
 * at about three quarters of the height), so a swimmer at rest breathes.
 * Also how deep water must be before a body floats instead of wading.
 */
export const SWIM_FLOAT_SUBMERSION = 0.62 as const satisfies number;

/**
 * A body at least this far under, in water deep enough to float in, swims;
 * one less deep (dropping in from above, or hauling itself out) is still
 * under gravity's pull.
 */
export const SWIM_ENTRY_SUBMERSION = 0.45 as const satisfies number;

/** How much higher (a fraction of its height) a swimmer holding jump rides in the water. */
export const SWIM_TREAD_LIFT = 0.1 as const satisfies number;

/** Swimming speed as a fraction of the walking speed (sprinting scales it as on land). */
export const SWIM_SPEED_MULTIPLIER = 0.6 as const satisfies number;

/**
 * The water's drag on a swimmer's horizontal speed, per second (like the
 * world's ground and air friction): a stroke glides on a little.
 */
export const SWIM_FRICTION = 4 as const satisfies number;

/** How fast a swimmer holding jump rises through the water. */
export const SWIM_RISE_SPEED = 4 as const satisfies number;

/** The fastest the water lifts an idle swimmer back up to its float line. */
export const SWIM_FLOAT_SPEED = 1.5 as const satisfies number;

/** The fastest a swimmer riding above its float line settles back down. */
export const SWIM_SETTLE_SPEED = 2.5 as const satisfies number;

/** How fast a swimmer holding crouch dives. */
export const SWIM_DIVE_SPEED = 3.5 as const satisfies number;

/**
 * Vertical speed toward the float line per unit of height away from it
 * (per second), up to the float, rise or settle speed: the water carries a
 * swimmer back to the surface smoothly rather than bobbing it about.
 */
export const SWIM_FLOAT_STIFFNESS = 3 as const satisfies number;

/**
 * The fraction of the gap to the vertical speed the water wants that a
 * swimmer closes each fixed step: a plunge from a height is slowed within
 * a fraction of a second, a couple of blocks under.
 */
export const SWIM_VERTICAL_BLEND = 0.12 as const satisfies number;

/** How fast a body hauls itself up a bank out of the water. */
export const SWIM_CLIMB_SPEED = 4.5 as const satisfies number;

/** How far ahead of a body along its push a bank is looked for. */
export const SWIM_CLIMB_PROBE_DISTANCE = 0.2 as const satisfies number;

/**
 * A bank can be climbed when a body with its feet this far over the water
 * would stand on it: banks up to this plus a step (about a block) over the
 * water.
 */
export const SWIM_CLIMB_LEDGE_FEET_ABOVE_WATER = 0.5 as const satisfies number;

/** A body keeps hauling itself up a bank until its feet are this far over the water. */
export const SWIM_CLIMB_MAX_FEET_ABOVE_WATER = 0.65 as const satisfies number;

export interface ISwimState {
  /** Whether the body swims this step. */
  swimming: boolean;
  /** The open water's surface over the body, or null over dry land and ice. */
  level: number | null;
  /** The fraction (0 to 1) of the body under the water. */
  submersion: number;
  /** Where the water holds the body's feet afloat (meaningless without water). */
  float_feet_y: number;
}

const DRY: Readonly<ISwimState> = Object.freeze({
  swimming: false,
  level: null,
  submersion: 0,
  float_feet_y: 0,
});

/**
 * Whether a body of `box`'s footprint and height with its feet at `feet_y`
 * swims at (x, z): far enough under open water that is deeper there than
 * the body floats (what it stands on lies below its float line).
 */
export function resolveSwimState(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  box: ICollisionBox,
): ISwimState {
  const level: number | null = collision.sampleWaterLevel?.(x, z) ?? null;
  if (level === null || !(box.height > 0)) {
    return DRY;
  }
  const submersion: number = Math.min(Math.max((level - feet_y) / box.height, 0), 1);
  const float_feet_y: number = level - SWIM_FLOAT_SUBMERSION * box.height;
  if (submersion < SWIM_ENTRY_SUBMERSION) {
    return { swimming: false, level, submersion, float_feet_y };
  }
  const ground: number = bodySupportHeight(collision, x, z, feet_y, box.radius);
  return { swimming: ground < float_feet_y, level, submersion, float_feet_y };
}

/** Which way a swimmer is pushing itself through the water vertically. */
export type TSwimVerticalIntent = "float" | "rise" | "dive";

/**
 * The vertical intent of the held keys: jump rises, crouch dives, both or
 * neither float.
 */
export function swimVerticalIntent(
  inputs: { jump?: boolean; crouch?: boolean } | null,
): TSwimVerticalIntent {
  const jump: boolean = !!inputs?.jump;
  const crouch: boolean = !!inputs?.crouch;
  if (jump === crouch) {
    return "float";
  }
  return jump ? "rise" : "dive";
}

/**
 * A swimmer's vertical speed after one fixed step: closing
 * SWIM_VERTICAL_BLEND of the gap to the speed the water and its kicking
 * want — down at the dive speed, or toward its float line (riding
 * SWIM_TREAD_LIFT higher holding jump) at no more than the float, rise or
 * settle speed. Gravity plays no part: the water holds a swimmer up.
 */
export function swimVerticalVelocity(
  vy: number,
  feet_y: number,
  swim: ISwimState,
  height: number,
  intent: TSwimVerticalIntent,
): number {
  let target: number;
  if (intent === "dive") {
    target = -SWIM_DIVE_SPEED;
  } else {
    const goal: number = swim.float_feet_y + (intent === "rise" ? SWIM_TREAD_LIFT * height : 0);
    const up: number = intent === "rise" ? SWIM_RISE_SPEED : SWIM_FLOAT_SPEED;
    target = Math.min(Math.max((goal - feet_y) * SWIM_FLOAT_STIFFNESS, -SWIM_SETTLE_SPEED), up);
  }
  return vy + (target - vy) * SWIM_VERTICAL_BLEND;
}

/**
 * Whether a body in the water pushing along (wish_x, wish_z) is up against
 * a bank it can climb out onto: something stops it just ahead, and a body
 * there with its feet SWIM_CLIMB_LEDGE_FEET_ABOVE_WATER over the water
 * would stand on it unobstructed. The caller hauls a body holding jump up
 * at SWIM_CLIMB_SPEED while this holds, until its feet are
 * SWIM_CLIMB_MAX_FEET_ABOVE_WATER over the water and it steps on.
 */
export function isClimbingOutOfWater(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  box: ICollisionBox,
  level: number | null,
  wish_x: number,
  wish_z: number,
): boolean {
  if (level === null || feet_y >= level + SWIM_CLIMB_MAX_FEET_ABOVE_WATER) {
    return false;
  }
  const probe_x: number = x + wish_x * SWIM_CLIMB_PROBE_DISTANCE;
  const probe_z: number = z + wish_z * SWIM_CLIMB_PROBE_DISTANCE;
  if (!isBodyObstructed(collision, probe_x, probe_z, feet_y, box)) {
    return false;
  }
  const ledge_feet: number = Math.max(feet_y, level + SWIM_CLIMB_LEDGE_FEET_ABOVE_WATER);
  return !isBodyObstructed(collision, probe_x, probe_z, ledge_feet, box);
}
