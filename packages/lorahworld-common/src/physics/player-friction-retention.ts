// player-friction-retention.ts
//
// The fraction of a player's horizontal velocity each fixed step keeps on
// the ground and in the air: the world's friction coefficients (see
// `MovementFriction.ts`) scaled by the player's own multiplier.

import {
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
  DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  movementFrictionRetentionPerStep,
  sanitizeMovementFrictionCoefficient,
} from "./MovementFriction";

/**
 * The friction a player's horizontal velocity is subject to this step: the
 * world's per-second coefficients (see `MovementFriction.ts`) scaled by the
 * player's own multiplier (1 = the world's friction, 0 = frictionless, e.g.
 * under a spell). Every field is optional so callers that do not care get
 * the defaults, and non-finite or negative values are treated as the
 * default rather than poisoning the simulation.
 */
export interface IPlayerMovementFrictionOpts {
  ground_friction?: number;
  air_friction?: number;
  multiplier?: number;
}

export interface IPlayerFrictionRetention {
  /** The player's own friction multiplier (also scaling the water's drag). */
  multiplier: number;
  /** Fraction of horizontal velocity kept per step on the ground. */
  ground: number;
  /** ...and in the air. */
  air: number;
}

export function resolvePlayerFrictionRetention(
  friction: IPlayerMovementFrictionOpts,
  delta_time: number,
): IPlayerFrictionRetention {
  const multiplier: number = friction.multiplier ?? DEFAULT_PLAYER_FRICTION_MULTIPLIER;
  return {
    multiplier,
    ground: movementFrictionRetentionPerStep(
      sanitizeMovementFrictionCoefficient(friction.ground_friction, DEFAULT_GROUND_FRICTION),
      multiplier,
      delta_time,
    ),
    air: movementFrictionRetentionPerStep(
      sanitizeMovementFrictionCoefficient(friction.air_friction, DEFAULT_AIR_FRICTION),
      multiplier,
      delta_time,
    ),
  };
}
