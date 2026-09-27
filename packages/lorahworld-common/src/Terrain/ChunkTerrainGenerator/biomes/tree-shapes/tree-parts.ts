// tree-parts.ts
//
// The parts every tree shape is drawn from, onto the relative sketchpad of
// `tree-builder.ts`: trunk columns (one wide or thicker), buttress roots,
// leaf blobs and flat leaf discs, and the compass directions stems and
// clusters spread in. Randomness comes from the tree's own seeded stream.

import type { TSeededRandom } from "../../seeded-random";
import type { ITreeBuilder } from "./tree-builder";

/**
 * A trunk of `width` × `width` columns (the extra ones towards +x / +z)
 * from `from_dy` to `to_dy` inclusive.
 */
export function drawThickTrunk(
  builder: ITreeBuilder,
  width: number,
  from_dy: number,
  to_dy: number,
): void {
  for (let dx = 0; dx < width; dx++) {
    for (let dz = 0; dz < width; dz++) {
      drawTrunk(builder, dx, dz, from_dy, to_dy);
    }
  }
}

/**
 * Buttress roots flaring from the foot of a `width`-wide trunk: `count`
 * logs on the ground beside it on distinct sides, each rising a second
 * block against the trunk half the time.
 */
export function drawRoots(
  builder: ITreeBuilder,
  random: TSeededRandom,
  width: number,
  count: number,
): void {
  for (const [ox, oz] of shuffled(random, CARDINAL_DIRECTIONS).slice(0, count)) {
    // Which of the trunk's columns on that side the root hugs
    const along = Math.floor(random() * width);
    const dx = ox > 0 ? width : ox < 0 ? -1 : along;
    const dz = oz > 0 ? width : oz < 0 ? -1 : along;
    const height = random() < 0.5 ? 2 : 1;
    drawTrunk(builder, dx, dz, 0, height - 1);
  }
}

/** A straight column of wood from `from_dy` to `to_dy` inclusive. */
export function drawTrunk(
  builder: ITreeBuilder,
  dx: number,
  dz: number,
  from_dy: number,
  to_dy: number,
): void {
  for (let dy = from_dy; dy <= to_dy; dy++) {
    builder.log(dx, dy, dz);
  }
}

/** Blob cells further out than this (normalized) are its rim, where `ragged` bites. */
const BLOB_RIM = 0.55;

/**
 * An ellipsoid of leaves around (cx, cy, cz) with the given radii, each
 * rim cell left out with chance `ragged` so crowns come out lumpy rather
 * than as perfect balls.
 */
export function drawLeafBlob(
  builder: ITreeBuilder,
  random: TSeededRandom,
  center: readonly [number, number, number],
  radius: number,
  depth: number,
  ragged: number,
): void {
  const [cx, cy, cz] = center;
  const rh = radius + 0.5;
  const rv = depth + 0.5;
  for (let dy = -depth; dy <= depth; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        const d = (dx / rh) ** 2 + (dy / rv) ** 2 + (dz / rh) ** 2;
        if (d > 1 || (d > BLOB_RIM && random() < ragged)) {
          continue;
        }
        builder.leaf(cx + dx, cy + dy, cz + dz);
      }
    }
  }
}

/**
 * A flat square of leaves at height `dy` around (cx, cz). From radius 2 the
 * corners are cut off so it reads round; every other edge cell of a radius
 * one or more is left out with chance `ragged`. Radius 0 is a plus-shaped
 * collar around the centre.
 */
export function drawLeafDisc(
  builder: ITreeBuilder,
  random: TSeededRandom,
  cx: number,
  dy: number,
  cz: number,
  radius: number,
  ragged: number,
): void {
  if (radius <= 0) {
    for (const [ox, oz] of CARDINAL_DIRECTIONS) {
      builder.leaf(cx + ox, dy, cz + oz);
    }
    builder.leaf(cx, dy, cz);
    return;
  }
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dz = -radius; dz <= radius; dz++) {
      const corner = Math.abs(dx) === radius && Math.abs(dz) === radius;
      if (corner && radius >= 2) {
        continue;
      }
      const edge = Math.abs(dx) === radius || Math.abs(dz) === radius;
      if (edge && random() < ragged) {
        continue;
      }
      builder.leaf(cx + dx, dy, cz + dz);
    }
  }
}

/** The four horizontal directions a root or an arm can grow in. */
export const CARDINAL_DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/** The eight compass directions a limb can reach in, going round. */
export const COMPASS_DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/** `count` of the compass directions, spread evenly round from a random start. */
export function spreadCompassDirections(
  random: TSeededRandom,
  count: number,
): (readonly [number, number])[] {
  const start = Math.floor(random() * COMPASS_DIRECTIONS.length);
  const directions: (readonly [number, number])[] = [];
  for (let i = 0; i < count; i++) {
    const index =
      (start + Math.round((i * COMPASS_DIRECTIONS.length) / count)) %
      COMPASS_DIRECTIONS.length;
    directions.push(COMPASS_DIRECTIONS[index]!);
  }
  return directions;
}

/** A copy of `items` in random order (Fisher–Yates on the seeded stream). */
export function shuffled<T>(random: TSeededRandom, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}
