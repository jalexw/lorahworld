// effect-seed.ts
//
// The dice of the transient effects: a seed hashed from an id (an effect's,
// a projectile's, a mob's) and a small seeded generator, so where each
// flame licks up, how a lightning bolt forks or which way a mote circles is
// a pure function of the thing it belongs to — the same every frame, on
// every client and in every test.

/** A 32-bit unsigned FNV-1a hash of a string. */
export function seedFromString(text: string): number {
  let hash: number = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** {@link seedFromString} as a fraction in [0, 1). */
export function seedFraction(text: string): number {
  return seedFromString(text) / 0x100000000;
}

/**
 * A seeded generator of fractions in [0, 1) (mulberry32): the same seed
 * always deals the same sequence.
 */
export function createSeededRandom(seed: number): () => number {
  let state: number = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t: number = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}
