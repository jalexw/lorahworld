// campfire-proximity.ts
//
// How close the nearest campfire is, as the ambience hears it: its roar and
// crackles swell as the listener walks up to it, falling away with the
// square of the distance and gone past earshot. The nearest fire is looked
// up on a throttle by the soundscape (the same nearest-first pick the
// campfire lights make, `world/blocks/campfire-lights.ts`). Pure.

/** Farther than this a campfire is not heard at all (world units). */
export const CAMPFIRE_EARSHOT = 18 as const satisfies number;

/** The distance over which a fire's loudness halves from standing at it (roughly). */
export const CAMPFIRE_HALF_DISTANCE = 3 as const satisfies number;

function inverseSquare(distance: number): number {
  const d: number = Math.max(0, distance - 1) / CAMPFIRE_HALF_DISTANCE;
  return 1 / (1 + d * d);
}

/** A campfire at a distance as a loudness in [0, 1] (0 for none, or out of earshot). */
export function campfireProximity(distance: number | null): number {
  if (distance === null || !Number.isFinite(distance) || distance >= CAMPFIRE_EARSHOT) {
    return 0;
  }
  const edge: number = inverseSquare(CAMPFIRE_EARSHOT);
  return Math.min(1, Math.max(0, (inverseSquare(distance) - edge) / (1 - edge)));
}
