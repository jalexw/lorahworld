// campfire-proximity.ts
//
// How close the nearest campfire — and the nearest fountain — is, as the
// ambience hears it: a fire's roar and crackles, a fountain's babble, swell
// as the listener walks up to it, falling away with the square of the
// distance and gone past earshot. The nearest of each is looked up on a
// throttle by the soundscape (the same nearest-first picks the campfire
// lights and the fountain spray make, `world/blocks/campfire-lights.ts` and
// `world/life/fountain-spray/fountain-sources.ts`). Pure.

/** Farther than this a campfire is not heard at all (world units). */
export const CAMPFIRE_EARSHOT = 18 as const satisfies number;

/** The distance over which a fire's loudness halves from standing at it (roughly). */
export const CAMPFIRE_HALF_DISTANCE = 3 as const satisfies number;

/** Farther than this a fountain is not heard at all (world units): a murmur carries less than a fire's roar. */
export const FOUNTAIN_EARSHOT = 16 as const satisfies number;

/** The distance over which a fountain's babble halves from standing at it (roughly). */
export const FOUNTAIN_HALF_DISTANCE = 2.5 as const satisfies number;

function inverseSquare(distance: number, half_distance: number): number {
  const d: number = Math.max(0, distance - 1) / half_distance;
  return 1 / (1 + d * d);
}

/** A sound source at a distance as a loudness in [0, 1] (0 for none, or out of earshot). */
function proximity(distance: number | null, earshot: number, half_distance: number): number {
  if (distance === null || !Number.isFinite(distance) || distance >= earshot) {
    return 0;
  }
  const edge: number = inverseSquare(earshot, half_distance);
  return Math.min(1, Math.max(0, (inverseSquare(distance, half_distance) - edge) / (1 - edge)));
}

/** A campfire at a distance as a loudness in [0, 1] (0 for none, or out of earshot). */
export function campfireProximity(distance: number | null): number {
  return proximity(distance, CAMPFIRE_EARSHOT, CAMPFIRE_HALF_DISTANCE);
}

/** A fountain at a distance as a loudness in [0, 1] (0 for none, or out of earshot). */
export function fountainProximity(distance: number | null): number {
  return proximity(distance, FOUNTAIN_EARSHOT, FOUNTAIN_HALF_DISTANCE);
}
