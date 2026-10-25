// atmosphere-hash.ts
//
// The sky's dice: integer hashes of a few numbers, so every cosmetic choice
// the atmosphere makes — when a shooting star falls and where, when
// lightning strikes, where a flock of birds wheels — is a pure function of
// the world and its clock. Every client in a world rolls the same numbers
// from the same `world_time`, so players standing together see the same
// meteor and the same flash, and tests see them too, with no random state
// carried between frames.

/** A 32-bit unsigned hash of up to four integers. */
export function atmosphereHash(a: number, b: number = 0, c: number = 0, d: number = 0): number {
  let h: number = Math.imul((a | 0) ^ 0x3c6ef372, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15) ^ (b | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13) ^ (c | 0), 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 16) ^ (d | 0), 0x165667b1);
  h ^= h >>> 15;
  return h >>> 0;
}

/** {@link atmosphereHash} as a fraction in [0, 1). */
export function atmosphereHash01(a: number, b: number = 0, c: number = 0, d: number = 0): number {
  return atmosphereHash(a, b, c, d) / 0x100000000;
}

/** A stable 32-bit seed for a world, from its id (FNV-1a). */
export function worldSeed(world_id: string): number {
  let h: number = 0x811c9dc5;
  for (let i = 0; i < world_id.length; i++) {
    h ^= world_id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * A stream of fractions in [0, 1) drawn from one seed (xorshift32) — for
 * effects that need several numbers per roll (a meteor's start, heading,
 * length and brightness).
 */
export function seededStream(seed: number): () => number {
  let state: number = (seed | 0) || 0x9e3779b9;
  return (): number => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x100000000;
  };
}
