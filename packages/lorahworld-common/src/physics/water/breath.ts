// breath.ts
//
// Holding your breath: while a player's eyes are under open water their
// breath runs out over BREATH_MAX_SECONDS; once it is gone they drown, one
// hit of DROWNING_HIT_FRACTION of their maximum health every
// DROWNING_HIT_INTERVAL_SECONDS, until they surface or die. Surfacing
// refills the breath over BREATH_REFILL_SECONDS. Pure: the server steps it
// once a tick (`GameState/simulation/apply-drowning.ts`).

import type { IWorldCollision } from "../collision/WorldCollision";

/** How long a full breath lasts under water. */
export const BREATH_MAX_SECONDS = 10 as const satisfies number;

/** How long an empty breath takes to refill above water. */
export const BREATH_REFILL_SECONDS = 2 as const satisfies number;

/** How often a player out of breath takes a drowning hit. */
export const DROWNING_HIT_INTERVAL_SECONDS = 1 as const satisfies number;

/** Each drowning hit, as a fraction of the player's maximum health. */
export const DROWNING_HIT_FRACTION = 0.1 as const satisfies number;

/** A player's breath, as stored: absent fields are a full breath and no drowning. */
export interface IBreathState {
  /** Seconds of breath left. */
  breath?: number;
  /** Seconds spent out of breath towards the next drowning hit. */
  drowning_seconds?: number;
}

export interface IBreathStep {
  /** The breath left, or undefined once it is full again. */
  breath: number | undefined;
  /** Seconds towards the next hit, or undefined while not drowning. */
  drowning_seconds: number | undefined;
  /** How many drowning hits fell due this step. */
  hits: number;
}

/** Whether eyes at `eye_height` above feet at `position` are under the open water there. */
export function isHeadUnderWater(
  collision: IWorldCollision,
  position: readonly [number, number, number],
  eye_height: number,
): boolean {
  const level = collision.sampleWaterLevel?.(position[0], position[2]) ?? null;
  return level !== null && level > position[1] + eye_height;
}

/** Advance a player's breath by `delta_seconds`, under water or not. */
export function stepBreath(
  state: IBreathState,
  under_water: boolean,
  delta_seconds: number,
): IBreathStep {
  const breath: number = state.breath ?? BREATH_MAX_SECONDS;
  if (!under_water) {
    const refilled = breath + (delta_seconds * BREATH_MAX_SECONDS) / BREATH_REFILL_SECONDS;
    return {
      breath: refilled >= BREATH_MAX_SECONDS ? undefined : refilled,
      drowning_seconds: undefined,
      hits: 0,
    };
  }
  const left = breath - delta_seconds;
  if (left > 0) {
    return { breath: left, drowning_seconds: undefined, hits: 0 };
  }
  // Out of breath: whatever of the step the breath did not cover drowns
  let drowning = (state.drowning_seconds ?? 0) + Math.min(delta_seconds, -left);
  const hits = Math.floor(drowning / DROWNING_HIT_INTERVAL_SECONDS + 1e-9);
  drowning = Math.max(0, drowning - hits * DROWNING_HIT_INTERVAL_SECONDS);
  return { breath: 0, drowning_seconds: drowning, hits };
}
