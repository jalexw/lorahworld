import {
  ellipsoidDistance,
  roundedBoxDistance,
  smoothSubtract,
  smoothUnion,
  sphereDistance,
  type DistanceField,
  type Vec3,
} from "./sdf";

/**
 * One feature sculpted onto the head: a shape smoothly added to it (a
 * cheekbone, a chin, a nose) or carved out of it (an eye socket, a cleft),
 * with a sphere that contains it. A head mesh samples its field tens of
 * thousands of times, nearly all of them far from any one feature, so
 * {@link withFeatures} skips a feature wherever its bounding sphere shows it
 * cannot reach the surface — the difference between a head that builds in
 * a few milliseconds and one that hitches the frame.
 */
export interface HeadFeature {
  readonly op: "add" | "carve";
  readonly blend: number;
  readonly boundCenter: Vec3;
  readonly boundRadius: number;
  readonly distance: DistanceField;
}

/** Slack on the bounds, for the approximate (not quite exact) ellipsoid distances. */
const BOUND_MARGIN: number = 0.02;

export function sphereFeature(
  op: HeadFeature["op"],
  center: Vec3,
  radius: number,
  blend: number,
): HeadFeature {
  return {
    op,
    blend,
    boundCenter: center,
    boundRadius: radius,
    distance: (x, y, z) => sphereDistance(x, y, z, center, radius),
  };
}

export function ellipsoidFeature(
  op: HeadFeature["op"],
  center: Vec3,
  radii: Vec3,
  blend: number,
): HeadFeature {
  return {
    op,
    blend,
    boundCenter: center,
    boundRadius: Math.max(radii[0], radii[1], radii[2]),
    distance: (x, y, z) => ellipsoidDistance(x, y, z, center, radii),
  };
}

export function roundedBoxFeature(
  op: HeadFeature["op"],
  center: Vec3,
  halfSize: Vec3,
  rounding: number,
  blend: number,
): HeadFeature {
  return {
    op,
    blend,
    boundCenter: center,
    boundRadius: Math.hypot(halfSize[0], halfSize[1], halfSize[2]),
    distance: (x, y, z) => roundedBoxDistance(x, y, z, center, halfSize, rounding),
  };
}

/**
 * A head's field: `base` with each feature blended on (or carved out) in
 * order. Features may themselves be built with `withFeatures`; a head
 * flattens its whole stack into one list (see {@link listFeatures}) so a
 * sample walks one tight loop rather than a chain of closures.
 */
export interface FeaturedField extends DistanceField {
  readonly base: DistanceField;
  readonly features: readonly HeadFeature[];
}

/** The base field and every feature stacked on it, innermost first. */
function flatten(field: DistanceField): { base: DistanceField; features: HeadFeature[] } {
  const featured = field as Partial<FeaturedField>;
  if (featured.base && featured.features) {
    const inner = flatten(featured.base);
    return { base: inner.base, features: [...inner.features, ...featured.features] };
  }
  return { base: field, features: [] };
}

/**
 * Sample `base` with the features at `indices` (the first `count` of
 * them) applied in order.
 */
export function sampleFeatures(
  base: DistanceField,
  features: readonly HeadFeature[],
  indices: ArrayLike<number>,
  count: number,
  x: number,
  y: number,
  z: number,
): number {
  let distance: number = base(x, y, z);
  for (let index = 0; index < count; index++) {
    const feature: HeadFeature = features[indices[index]!]!;
    const center: Vec3 = feature.boundCenter;
    const dx: number = x - center[0];
    const dy: number = y - center[1];
    const dz: number = z - center[2];
    // The feature's own distance is at least this
    const atLeast: number =
      Math.sqrt(dx * dx + dy * dy + dz * dz) - feature.boundRadius - BOUND_MARGIN;
    if (feature.op === "add") {
      if (atLeast >= distance + feature.blend) {
        continue;
      }
      distance = smoothUnion(distance, feature.distance(x, y, z), feature.blend);
    } else {
      if (atLeast >= feature.blend - distance) {
        continue;
      }
      distance = smoothSubtract(distance, feature.distance(x, y, z), feature.blend);
    }
  }
  return distance;
}

/**
 * Which features can reach a ray out of the head's centre along the unit
 * direction `(dx, dy, dz)` — those whose bounding sphere (grown by its
 * blend) the ray passes through — written into `into`; returns how many.
 * A mesh marches each vertex's ray against only these, and on most of the
 * head (the crown, the back) that is none of them.
 */
export function featuresAlongRay(
  features: readonly HeadFeature[],
  dx: number,
  dy: number,
  dz: number,
  into: Int32Array,
): number {
  let count: number = 0;
  for (let index = 0; index < features.length; index++) {
    const feature: HeadFeature = features[index]!;
    const [cx, cy, cz] = feature.boundCenter;
    const reach: number = feature.boundRadius + feature.blend + BOUND_MARGIN;
    const along: number = cx * dx + cy * dy + cz * dz;
    const awaySquared: number = cx * cx + cy * cy + cz * cz - along * along;
    if (along > -reach && awaySquared < reach * reach) {
      into[count++] = index;
    }
  }
  return count;
}

export function withFeatures(
  baseField: DistanceField,
  added: readonly HeadFeature[],
): FeaturedField {
  const { base, features } = flatten(baseField);
  features.push(...added);
  const all = Int32Array.from(features.keys());
  const count: number = features.length;
  const field = (x: number, y: number, z: number): number =>
    sampleFeatures(base, features, all, count, x, y, z);
  return Object.assign(field, { base, features: [...features] });
}
