// MovementFriction.ts
//
// Per-world movement friction: how quickly a player's horizontal velocity
// bleeds away each physics step, on the ground and in the air. Both values
// are stored on the world's `worlds` row, live in the game state, ride on
// every `timeSync` broadcast (so the client predicts with the live values),
// and are the settings an operator tunes to make movement feel heavier or
// slipperier.
//
// A friction coefficient is expressed per second, independent of the fixed
// physics timestep: each step retains `1 - friction * dt` of the horizontal
// velocity. Zero is frictionless; `MAX_MOVEMENT_FRICTION` stops a player dead
// within a single step. Friction never changes a player's top speed — the
// movement push is sized against it (see `PlayerMovementTuning.ts`) — only
// how quickly they get up to speed and how quickly they stop. The defaults
// reproduce Minecraft's footing: about 0.817 of the velocity kept per 1/60 s
// step on the ground (dirt, 0.546 per 1/20 s tick) and 0.968 in the air
// (0.91 per tick).
//
// A player's own `friction_multiplier` (see `ServerPlayerState`) scales the
// world's coefficient before it is applied, which is how a spell or ability
// makes a player frictionless (0), icy (< 1) or sticky (> 1) without touching
// the world setting.

import type { z as zod } from "zod";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";

/** Ground friction matching Minecraft's normal footing (~0.817 kept per step). */
export const DEFAULT_GROUND_FRICTION = 11 as const satisfies number;

/** Air friction matching Minecraft's air drag (~0.968 kept per step). */
export const DEFAULT_AIR_FRICTION = 1.9 as const satisfies number;

/**
 * The largest meaningful coefficient: `friction * dt` reaches 1, so the whole
 * horizontal velocity is shed in one fixed step.
 */
export const MAX_MOVEMENT_FRICTION: number = 1 / PHYSICS_FIXED_TIMESTEP;

/** The neutral per-player multiplier: the world's friction applies as-is. */
export const DEFAULT_PLAYER_FRICTION_MULTIPLIER = 1 as const satisfies number;

/** A world's two friction coefficients, per second. */
export interface IMovementFriction {
  ground_friction: number;
  air_friction: number;
}

export const DEFAULT_MOVEMENT_FRICTION: Readonly<IMovementFriction> =
  Object.freeze({
    ground_friction: DEFAULT_GROUND_FRICTION,
    air_friction: DEFAULT_AIR_FRICTION,
  });

export function isValidMovementFrictionCoefficient(
  val: unknown,
): val is number {
  return (
    typeof val === "number" &&
    Number.isFinite(val) &&
    val >= 0 &&
    val <= MAX_MOVEMENT_FRICTION
  );
}

/** Schema for one friction coefficient (a world setting or config default). */
export function createMovementFrictionCoefficientSchema(z: typeof zod) {
  return z
    .number()
    .finite()
    .min(0, "Friction cannot be negative (0 is frictionless).")
    .max(
      MAX_MOVEMENT_FRICTION,
      `Friction above ${MAX_MOVEMENT_FRICTION} cannot shed more than the whole velocity per physics step.`,
    );
}

/**
 * Schema for a player's friction multiplier: 0 is frictionless, 1 leaves the
 * world's friction untouched, larger values make the player grip harder.
 */
export function createPlayerFrictionMultiplierSchema(z: typeof zod) {
  return z
    .number()
    .finite()
    .nonnegative("A friction multiplier cannot be negative (0 is frictionless).");
}

/**
 * Sanitize a coefficient coming off the wire or out of a row: anything that
 * is not a finite non-negative number falls back to the given default rather
 * than NaN-poisoning the simulation, and values past the maximum clamp to it.
 */
export function sanitizeMovementFrictionCoefficient(
  val: unknown,
  fallback: number,
): number {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
    return fallback;
  }
  return Math.min(val, MAX_MOVEMENT_FRICTION);
}

/**
 * The fraction of horizontal velocity a player keeps after one fixed step
 * under a friction coefficient scaled by their multiplier: clamped to [0, 1]
 * so a huge coefficient or multiplier stops the player instead of reversing
 * them.
 */
export function movementFrictionRetentionPerStep(
  friction: number,
  multiplier: number = DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  dt: number = PHYSICS_FIXED_TIMESTEP,
): number {
  const coefficient: number = sanitizeMovementFrictionCoefficient(
    friction,
    DEFAULT_GROUND_FRICTION,
  );
  const scale: number =
    Number.isFinite(multiplier) && multiplier >= 0
      ? multiplier
      : DEFAULT_PLAYER_FRICTION_MULTIPLIER;
  const retention: number = 1 - coefficient * scale * dt;
  if (!(retention > 0)) {
    return 0;
  }
  return Math.min(retention, 1);
}
