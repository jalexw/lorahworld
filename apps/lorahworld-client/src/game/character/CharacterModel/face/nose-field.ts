import type { NoseStyle } from "@lorahworld/common/player";
import { NOSE_ANCHOR_Y, NOSE_STYLE_REGISTRY, type NoseBlob } from "./nose-styles";
import { ellipsoidDistance, smoothUnion, type DistanceField, type Vec3 } from "./sdf";

interface PlacedBlob {
  readonly center: Vec3;
  readonly radii: Vec3;
}

/**
 * Distance to a rod from `a` to `b` whose radius tapers from `ra` to `rb`
 * (a capsule with a linearly interpolated radius — close enough to a true
 * round cone for the thin bridge of a nose).
 */
function taperedRodDistance(
  x: number,
  y: number,
  z: number,
  a: Vec3,
  b: Vec3,
  ra: number,
  rb: number,
): number {
  const bax: number = b[0] - a[0];
  const bay: number = b[1] - a[1];
  const baz: number = b[2] - a[2];
  const pax: number = x - a[0];
  const pay: number = y - a[1];
  const paz: number = z - a[2];
  const lengthSquared: number = bax * bax + bay * bay + baz * baz;
  const t: number = Math.min(
    1,
    Math.max(0, (pax * bax + pay * bay + paz * baz) / lengthSquared),
  );
  const dx: number = pax - bax * t;
  const dy: number = pay - bay * t;
  const dz: number = paz - baz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}

/** Below this nose size a nose is drawn at its flattest ({@link NOSE_SOFT_DEPTH}). */
export const NOSE_SOFT_SIZE: number = 1;
/** At and above this nose size a nose stands out at its full depth — a villain's nose. */
export const NOSE_FULL_DEPTH_SIZE: number = 1.25;
/** How far a small nose stands out of the face, as a share of its full depth. */
export const NOSE_SOFT_DEPTH: number = 0.55;

/**
 * How deep a nose of `size` is drawn, as a share of its sculpted depth: a
 * player's small nose is pressed back into the face to a soft little nub
 * (the Animal Crossing / Pokémon look), easing up to the full depth only at
 * the sizes a goblin's or evil wizard's nose is drawn at.
 */
export function noseDepthScale(size: number): number {
  const t: number = Math.min(1, Math.max(0, (size - NOSE_SOFT_SIZE) / (NOSE_FULL_DEPTH_SIZE - NOSE_SOFT_SIZE)));
  return NOSE_SOFT_DEPTH + (1 - NOSE_SOFT_DEPTH) * t * t * (3 - 2 * t);
}

/**
 * The nose of one style and size as a field, seated on the face whose
 * front surface depth is `faceSurfaceZ(x, y)`: each blob stands its `out`
 * in front of the face where it sits, everything scaled by `size` about
 * the nose's anchor height — and its depth out of the face by
 * {@link noseDepthScale}.
 */
export function createNoseField(
  noseStyle: NoseStyle,
  size: number,
  faceSurfaceZ: (x: number, y: number) => number,
): {
  field: DistanceField;
  blend: number;
  /** Every part of the nose lies inside this sphere. */
  boundCenter: Vec3;
  boundRadius: number;
} {
  const style = NOSE_STYLE_REGISTRY[noseStyle];
  const depth: number = noseDepthScale(size);

  const place = (blob: NoseBlob, side: 1 | -1 = 1): PlacedBlob => {
    const x: number = blob.x * size * side;
    const y: number = NOSE_ANCHOR_Y + (blob.y - NOSE_ANCHOR_Y) * size;
    // Pressed back into the face by the depth: a blob standing proud of the
    // face stands out less (a sunk one stays sunk), and its front-to-back
    // radius shrinks with it, so a soft nose is a flatter, rounder nub
    // rather than a smaller pointed one
    const front: number = blob.out + blob.radii[2];
    const out: number = (front > 0 ? front * depth : front) - blob.radii[2] * depth;
    return {
      center: [x, y, faceSurfaceZ(x, y) + out * size],
      radii: [blob.radii[0] * size, blob.radii[1] * size, blob.radii[2] * depth * size],
    };
  };

  const blobs: PlacedBlob[] = [place(style.tip)];
  if (style.nostrils) {
    blobs.push(place(style.nostrils, 1), place(style.nostrils, -1));
  }
  if (style.hump) {
    blobs.push(place(style.hump));
  }
  const bridge = style.bridge
    ? { top: place(style.bridge.top), bottom: place(style.bridge.bottom) }
    : null;
  const blend: number = style.blend * size;

  // A sphere around the whole nose: far outside it, the nose cannot change
  // the head, and the field skips it (most of a head mesh's samples)
  const boundCenter: Vec3 = blobs[0]!.center;
  let boundRadius: number = 0;
  for (const part of [...blobs, ...(bridge ? [bridge.top, bridge.bottom] : [])]) {
    const reach: number =
      Math.hypot(
        part.center[0] - boundCenter[0],
        part.center[1] - boundCenter[1],
        part.center[2] - boundCenter[2],
      ) + Math.max(...part.radii);
    boundRadius = Math.max(boundRadius, reach);
  }

  const field: DistanceField = (x: number, y: number, z: number): number => {
    let distance: number = Number.POSITIVE_INFINITY;
    if (bridge) {
      distance = taperedRodDistance(
        x,
        y,
        z,
        bridge.top.center,
        bridge.bottom.center,
        bridge.top.radii[0],
        bridge.bottom.radii[0],
      );
    }
    for (const blob of blobs) {
      const blobDistance: number = ellipsoidDistance(x, y, z, blob.center, blob.radii);
      distance = Number.isFinite(distance)
        ? smoothUnion(distance, blobDistance, blend)
        : blobDistance;
    }
    return distance;
  };

  return { field, blend, boundCenter, boundRadius };
}
