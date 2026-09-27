// SprintStamina.ts
//
// Sprinting is paid for with stamina. Every fixed physics step a sprinting
// player spends some; every other step (walking, crouching, standing,
// airborne) refills a little. A player who runs dry is *exhausted* and
// cannot sprint again until a quarter of the pool is back, so a drained
// sprinter walks for a moment instead of stuttering between a sprint step
// and a walk step. The pool's size comes from the Stamina stat (the caller
// scales `SPRINT_STAMINA_BASE_MAX` with `scaleMaxStamina`); the rates here
// are fixed, so a bigger pool means a longer sprint.
//
// Stamina is movement state, like velocity: the server and client prediction
// both advance it with `stepSprintStamina` on every fixed step and it rides
// on `playerMoved` for reconciliation, so the step a sprint runs out on is
// predicted exactly. Everything here is pure and deterministic.

import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";

/** A fresh character's stamina pool (the Stamina stat scales it). */
export const SPRINT_STAMINA_BASE_MAX = 100 as const satisfies number;

/**
 * Stamina a sprinting player spends per second: a fresh character can
 * sprint for ten seconds from full.
 */
export const SPRINT_STAMINA_DRAIN_PER_SECOND = 10 as const satisfies number;

/**
 * Seconds a player who is not sprinting takes to refill an empty pool,
 * whatever its size — so refilling is a little slower than draining, and a
 * higher Stamina stat means longer sprints, not slower recovery.
 */
export const SPRINT_STAMINA_REFILL_SECONDS = 12.5 as const satisfies number;

/**
 * An exhausted player can sprint again once this fraction of their pool is
 * back (about three seconds of recovery).
 */
export const SPRINT_STAMINA_RECOVERY_FRACTION = 0.25 as const satisfies number;

export interface ISprintStamina {
  /** Stamina left, 0..the player's maximum. */
  stamina: number;
  /** Ran dry and has not yet recovered enough to sprint again. */
  exhausted: boolean;
}

export interface ISprintStaminaStep {
  /** The stamina after this step. */
  next: ISprintStamina;
  /** Whether this step may run as a sprint. */
  sprinting: boolean;
}

/**
 * A usable maximum: a non-finite or non-positive value (a corrupt stat, a
 * payload missing the field) falls back to the base pool rather than
 * freezing sprinting or poisoning the simulation with NaN.
 */
export function sanitizeMaxSprintStamina(maxStamina: number): number {
  return Number.isFinite(maxStamina) && maxStamina > 0
    ? maxStamina
    : SPRINT_STAMINA_BASE_MAX;
}

/** A full, rested pool (what every spawn starts with). */
export function fullSprintStamina(maxStamina: number): ISprintStamina {
  return { stamina: sanitizeMaxSprintStamina(maxStamina), exhausted: false };
}

/**
 * The stamina a player has, as stored: absent (never simulated since
 * spawning) is a full pool, and a stored value is clamped into the current
 * maximum (the Stamina stat may have lowered it).
 */
export function resolveSprintStamina(
  stored: Partial<ISprintStamina> | undefined,
  maxStamina: number,
): ISprintStamina {
  const max: number = sanitizeMaxSprintStamina(maxStamina);
  const stamina: number | undefined = stored?.stamina;
  if (stamina === undefined || !Number.isFinite(stamina)) {
    return fullSprintStamina(max);
  }
  return {
    stamina: Math.min(max, Math.max(0, stamina)),
    exhausted: stored?.exhausted ?? false,
  };
}

/**
 * Advance a player's stamina by one fixed physics step. `wantsToSprint` is
 * whether their input asks to sprint (`isSprintingInput`); the returned
 * `sprinting` is whether the step may actually run as one. The step that
 * spends the last of the pool is still a sprint; the ones after it are not
 * until the player has recovered.
 */
export function stepSprintStamina(
  current: ISprintStamina,
  maxStamina: number,
  wantsToSprint: boolean,
): ISprintStaminaStep {
  const max: number = sanitizeMaxSprintStamina(maxStamina);
  const { stamina, exhausted } = resolveSprintStamina(current, max);

  if (wantsToSprint && !exhausted && stamina > 0) {
    const left: number =
      stamina - SPRINT_STAMINA_DRAIN_PER_SECOND * PHYSICS_FIXED_TIMESTEP;
    return left > 0
      ? { next: { stamina: left, exhausted: false }, sprinting: true }
      : { next: { stamina: 0, exhausted: true }, sprinting: true };
  }

  const refilled: number = Math.min(
    max,
    stamina + (max / SPRINT_STAMINA_REFILL_SECONDS) * PHYSICS_FIXED_TIMESTEP,
  );
  return {
    next: {
      stamina: refilled,
      exhausted:
        exhausted && refilled < max * SPRINT_STAMINA_RECOVERY_FRACTION,
    },
    sprinting: false,
  };
}
