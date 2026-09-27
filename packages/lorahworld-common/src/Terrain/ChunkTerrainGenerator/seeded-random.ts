// seeded-random.ts
//
// A tiny deterministic random stream for the generators' procedural shapes
// (branching trees, lumpy boulders): seeded from a lattice hash, it yields
// the same sequence on every runtime, so a chunk's trees and boulders are
// identical wherever and whenever it is generated. 32-bit integer math only,
// like noise.ts.

import { hashLatticePoint } from "./noise";

/** A source of numbers in [0, 1). */
export type TSeededRandom = () => number;

/** Mulberry32: a fast, well-mixed 32-bit generator. */
export function createSeededRandom(seed: number): TSeededRandom {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An unsigned 32-bit seed hashed from integer lattice coordinates. */
export function hashLatticeSeed(seed: number, x: number, y: number): number {
  return Math.floor(hashLatticePoint(seed, x, y) * 4294967296) >>> 0;
}

/** A uniform integer in the inclusive range, from one roll in [0, 1). */
export function integerInRange(
  range: readonly [min: number, max: number],
  roll: number,
): number {
  const [min, max] = range;
  return Math.min(max, min + Math.floor(roll * (max - min + 1)));
}

/**
 * The entry a roll in [0, 1) lands on when the entries share the unit
 * interval in proportion to their weights. Throws on an empty or weightless
 * list.
 */
export function pickWeighted<T extends { readonly weight: number }>(
  entries: readonly T[],
  roll: number,
): T {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (entries.length === 0 || total <= 0) {
    throw new Error("pickWeighted needs at least one positively weighted entry");
  }
  let threshold = roll * total;
  for (const entry of entries) {
    threshold -= entry.weight;
    if (threshold < 0) {
      return entry;
    }
  }
  // Only floating-point rounding gets here: the last entry that has weight
  return entries.findLast((entry) => entry.weight > 0)!;
}
