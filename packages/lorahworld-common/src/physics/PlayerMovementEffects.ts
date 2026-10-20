// PlayerMovementEffects.ts
//
// What a player's status effects do to their movement (see
// `@/StatusEffects` — haste, featherfall, water walking): a multiplier on
// the movement force, one on the jump, one on gravity while falling, and
// whether open water bears them up. The server simulates with these and
// the client predicts with the same values (it reads the player's effects
// off `playerStateUpdated`), so prediction holds while a spell lasts.

export interface IPlayerMovementEffects {
  /** Scales the movement force on top of the Speed stat (haste). */
  speed_multiplier: number;
  /** Scales the jump's launch speed. */
  jump_multiplier: number;
  /** Scales gravity while the player is falling (featherfall drifts down). */
  fall_gravity_multiplier: number;
  /** Whether open water's surface is ground underfoot. */
  water_walking: boolean;
}

export const NEUTRAL_PLAYER_MOVEMENT_EFFECTS: Readonly<IPlayerMovementEffects> =
  Object.freeze({
    speed_multiplier: 1,
    jump_multiplier: 1,
    fall_gravity_multiplier: 1,
    water_walking: false,
  });

function positiveOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

/** Effects coming off the wire or a caller, with anything malformed neutral. */
export function sanitizePlayerMovementEffects(
  effects: Partial<IPlayerMovementEffects> | null | undefined,
): IPlayerMovementEffects {
  if (!effects) {
    return { ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS };
  }
  return {
    speed_multiplier: positiveOr(effects.speed_multiplier, 1),
    jump_multiplier: positiveOr(effects.jump_multiplier, 1),
    fall_gravity_multiplier: positiveOr(effects.fall_gravity_multiplier, 1),
    water_walking: effects.water_walking === true,
  };
}

/** Whether two sets of effects move a player identically. */
export function arePlayerMovementEffectsEqual(
  a: IPlayerMovementEffects,
  b: IPlayerMovementEffects,
): boolean {
  return (
    a.speed_multiplier === b.speed_multiplier &&
    a.jump_multiplier === b.jump_multiplier &&
    a.fall_gravity_multiplier === b.fall_gravity_multiplier &&
    a.water_walking === b.water_walking
  );
}
