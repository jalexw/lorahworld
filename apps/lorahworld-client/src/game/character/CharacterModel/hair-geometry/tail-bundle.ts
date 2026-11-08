import { type BufferGeometry, Vector3 } from "three";
import { createHairLockGeometry } from "./lock";
import { mergeHairParts } from "./merge";
import { createHairRibbonGeometry, type HairRibbonSample } from "./ribbon";
import { lockNoise, lockShadeAlong, shadeHairPart, smoothRamp, UNDERLAYER_SHADE } from "./shade";
import { sampleHairCurve } from "./tail";

export interface HairTailBundleOptions {
  /** Locks round the tail. */
  readonly strands?: number;
  /** How far the locks turn round the tail from its tie to its end (radians). */
  readonly twist?: number;
  /** Varies the locks' lengths and shades. */
  readonly seed?: number;
  /** Rings down the tail. */
  readonly segments?: number;
}

/** Any unit vector square to `direction`. */
function perpendicular(direction: Vector3): Vector3 {
  const helper: Vector3 = Math.abs(direction.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  return new Vector3().crossVectors(direction, helper).normalize();
}

/** How far out from the tail's centre the locks lie, as a share of its radius. */
const STRAND_OFFSET: number = 0.6;
/**
 * The thinnest a tail gets toward its end, as a share of its fullest: a
 * tail stays a soft, chunky bunch to a rounded end rather than drawing
 * out to a wisp.
 */
const TAIL_END_FULLNESS: number = 0.5;

/**
 * A tail of hair — a ponytail, a pigtail — as a bundle of locks: a
 * shadowed core down `points` (a Catmull-Rom spline through them) with
 * `strands` locks wound gently round it, each `radius(t)` from the middle
 * (0 at the tie, 1 at the end) — never thinner than
 * {@link TAIL_END_FULLNESS} of its fullest — and tapering to its own
 * rounded end, so the tail reads as gathered hair rather than one smooth
 * sausage.
 */
export function createHairTailBundleGeometry(
  points: readonly Vector3[],
  styleRadius: (t: number) => number,
  { strands = 7, twist = 0.7, seed = 1, segments = 28 }: HairTailBundleOptions = {},
): BufferGeometry {
  let fullest: number = 0;
  for (let ring = 0; ring <= segments; ring++) {
    fullest = Math.max(fullest, styleRadius(ring / segments));
  }
  const radius = (t: number): number => Math.max(styleRadius(t), fullest * TAIL_END_FULLNESS);
  const curve = sampleHairCurve(points);
  const centres: Vector3[] = [];
  const normals: Vector3[] = [];
  const binormals: Vector3[] = [];
  let normal: Vector3 | null = null;
  for (let ring = 0; ring <= segments; ring++) {
    const t: number = ring / segments;
    const tangent: Vector3 = curve(Math.min(1, t + 0.005)).sub(curve(Math.max(0, t - 0.005))).normalize();
    normal ??= perpendicular(tangent);
    normal = normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    centres.push(curve(t));
    normals.push(normal.clone());
    binormals.push(new Vector3().crossVectors(tangent, normal));
  }

  const parts: BufferGeometry[] = [
    shadeHairPart(
      createHairLockGeometry(points, (t: number) => radius(t) * 0.7 * (1 - 0.4 * smoothRamp(t, 0.6, 0.95))),
      UNDERLAYER_SHADE,
    ),
  ];
  for (let strand = 0; strand < strands; strand++) {
    const noise = (channel: number): number => lockNoise(seed, strand, channel);
    const length: number = 0.86 + 0.14 * noise(1);
    const shade: number = 0.97 + 0.05 * noise(2);
    const start: number = ((strand + 0.3 * noise(3)) / strands) * Math.PI * 2;
    const rings: number = Math.max(4, Math.round(segments * length));
    const samples: HairRibbonSample[] = [];
    for (let ring = 0; ring <= rings; ring++) {
      const t: number = ring / segments;
      const along: number = ring / rings;
      const angle: number = start + twist * t;
      const out: Vector3 = normals[ring]!
        .clone()
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(binormals[ring]!, Math.sin(angle));
      const r: number = radius(t);
      // Tapering into a rounded end (the ribbon's tip dome), not a needle
      const taper: number = 1 - 0.5 * smoothRamp(along, 0.72, 1);
      samples.push({
        // The ends draw in together toward the tail's tip
        point: centres[ring]!.clone().addScaledVector(out, r * STRAND_OFFSET * (1 - 0.3 * smoothRamp(along, 0.6, 1))),
        outward: out,
        width: ((Math.PI * 2 * r * STRAND_OFFSET) / strands) * 1.9 * taper,
        thickness: r * 0.55 * taper,
        shade: lockShadeAlong(along) * shade,
      });
    }
    parts.push(createHairRibbonGeometry(samples));
  }
  return mergeHairParts(parts);
}
