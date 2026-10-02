import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from "three";
import type { Vec3 } from "./sdf";

export interface TaperedTubeOptions {
  /** Samples along the curve. */
  readonly lengthSegments?: number;
  /** Vertices around each ring. */
  readonly radialSegments?: number;
  /** The tube's radius at `t` in [0, 1] along it. */
  readonly radius: (t: number) => number;
  /**
   * How much rounder than tall the cross-section is: the radius toward
   * `flattenAlong` is multiplied by this (a brow or a lip lies flat on the
   * face rather than standing off it as a round rod).
   */
  readonly flatten?: number;
  /** The direction the cross-section is flattened along (usually out of the face). */
  readonly flattenAlong?: Vec3;
}

/**
 * A tube along a smooth curve through `points` whose radius varies along
 * its length, closed at both ends — the brows and lips are drawn with it.
 */
export function createTaperedTubeGeometry(
  points: readonly Vec3[],
  options: TaperedTubeOptions,
): BufferGeometry {
  const lengthSegments: number = options.lengthSegments ?? 24;
  const radialSegments: number = options.radialSegments ?? 8;
  const flatten: number = options.flatten ?? 1;
  const flattenAlong = new Vector3(...(options.flattenAlong ?? [0, 0, 1])).normalize();
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));

  const ringSize: number = radialSegments;
  const ringCount: number = lengthSegments + 1;
  // Every ring, plus one cap vertex at each end
  const vertexCount: number = ringCount * ringSize + 2;
  const positions = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  const tangent = new Vector3();
  const side = new Vector3();
  const out = new Vector3();
  const point = new Vector3();
  const vertex = new Vector3();

  for (let ring = 0; ring < ringCount; ring++) {
    const t: number = ring / lengthSegments;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, tangent);
    // A frame with one axis as close to `flattenAlong` as the tangent allows
    side.crossVectors(flattenAlong, tangent).normalize();
    out.crossVectors(tangent, side).normalize();
    const radius: number = options.radius(t);
    for (let step = 0; step < ringSize; step++) {
      const angle: number = (step / ringSize) * Math.PI * 2;
      vertex
        .copy(point)
        .addScaledVector(side, Math.cos(angle) * radius)
        .addScaledVector(out, Math.sin(angle) * radius * flatten);
      vertex.toArray(positions, (ring * ringSize + step) * 3);
    }
  }

  for (let ring = 0; ring < ringCount - 1; ring++) {
    for (let step = 0; step < ringSize; step++) {
      const a: number = ring * ringSize + step;
      const b: number = ring * ringSize + ((step + 1) % ringSize);
      const c: number = a + ringSize;
      const d: number = b + ringSize;
      indices.push(a, b, c, b, d, c);
    }
  }

  // Caps: fans to a vertex just past each end
  const startCap: number = ringCount * ringSize;
  const endCap: number = startCap + 1;
  curve.getPointAt(0, point);
  curve.getTangentAt(0, tangent);
  point.addScaledVector(tangent, -options.radius(0) * 0.5).toArray(positions, startCap * 3);
  curve.getPointAt(1, point);
  curve.getTangentAt(1, tangent);
  point.addScaledVector(tangent, options.radius(1) * 0.5).toArray(positions, endCap * 3);
  const lastRing: number = (ringCount - 1) * ringSize;
  for (let step = 0; step < ringSize; step++) {
    const next: number = (step + 1) % ringSize;
    indices.push(startCap, next, step);
    indices.push(endCap, lastRing + step, lastRing + next);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
