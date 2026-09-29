// weighted-pick.ts
//
// A weighted random pick over anything with a `spawn_weight`: which mob
// type the ambient spawner puts out (`mob-spawn-pool.ts`) and which variant
// a fresh mob wears (`mob-variants.ts`).

/** Anything a weighted roll can land on. */
export interface IWeighted {
  readonly spawn_weight: number;
}

/**
 * Pick one of the candidates at random, weighted by their spawn weights
 * (entries weighing nothing are never picked); null when there is nothing
 * to pick. `roll` is a random source in [0, 1), injectable so tests can pin
 * the pick.
 */
export function pickWeighted<T extends IWeighted>(
  candidates: readonly T[],
  roll: () => number = Math.random,
): T | null {
  const totalWeight: number = candidates.reduce(
    (sum, candidate) => sum + Math.max(0, candidate.spawn_weight),
    0,
  );
  if (totalWeight <= 0) {
    return null;
  }
  let remaining: number = roll() * totalWeight;
  let lastWeighted: T | null = null;
  for (const candidate of candidates) {
    if (candidate.spawn_weight <= 0) {
      continue;
    }
    lastWeighted = candidate;
    remaining -= candidate.spawn_weight;
    if (remaining < 0) {
      return candidate;
    }
  }
  // Floating point left a sliver: the last weighted candidate takes it
  return lastWeighted;
}

/**
 * One entry's share of the candidates' total weight, in [0, 1] (0 for an
 * entry weighing nothing, or when nothing weighs anything).
 */
export function getWeightedShare(
  entry: IWeighted,
  candidates: readonly IWeighted[],
): number {
  if (entry.spawn_weight <= 0) {
    return 0;
  }
  const totalWeight: number = candidates.reduce(
    (sum, candidate) => sum + Math.max(0, candidate.spawn_weight),
    0,
  );
  return totalWeight > 0 ? entry.spawn_weight / totalWeight : 0;
}
