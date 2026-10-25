// call-random.ts
//
// The dice the procedural call recipes roll: a number in a range, a whole
// count, a pick from a list. Each takes the random source, so a test with a
// fixed sequence builds the same call every time. Pure.

/** A number in [min, max). */
export function between(random: () => number, min: number, max: number): number {
  return min + (max - min) * random();
}

/** A whole number in [min, max]. */
export function countBetween(random: () => number, min: number, max: number): number {
  return Math.min(max, min + Math.floor(random() * (max - min + 1)));
}

/** One of the options. */
export function pickOne<T>(random: () => number, options: readonly T[]): T {
  return options[Math.min(options.length - 1, Math.floor(random() * options.length))]!;
}
