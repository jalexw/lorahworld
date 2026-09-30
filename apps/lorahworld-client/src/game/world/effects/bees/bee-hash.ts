// bee-hash.ts
//
// The bees' dice: an integer hash of a few numbers, so every choice a bee
// makes (which flower, how long it lingers, which way it loops) is a pure
// function of its hive, its index and its trip number — the same on every
// frame and in every test, with no random state to carry between frames.

/** A 32-bit unsigned hash of up to four integers. */
export function beeHash(a: number, b: number, c: number = 0, d: number = 0): number {
  let h: number = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15) ^ (b | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13) ^ (c | 0), 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 16) ^ (d | 0), 0x165667b1);
  h ^= h >>> 15;
  return h >>> 0;
}

/** {@link beeHash} as a fraction in [0, 1). */
export function beeHash01(a: number, b: number, c: number = 0, d: number = 0): number {
  return beeHash(a, b, c, d) / 0x100000000;
}

/** A hive's seed: its cell hashed, so neighbouring hives never fly in step. */
export function beeHiveSeed(hive: readonly [number, number, number]): number {
  return beeHash(hive[0], hive[1], hive[2], 0x62656573);
}
