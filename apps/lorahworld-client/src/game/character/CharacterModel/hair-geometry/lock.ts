import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { sampleHairCurve } from "./tail";

/** How far past its last ring each end of a lock closes, as a share of its radius there. */
const ROOT_CAP: number = 0.5;
const TIP_CAP: number = 0.8;

/** Any unit vector square to `direction`. */
function perpendicular(direction: Vector3): Vector3 {
  const helper: Vector3 = Math.abs(direction.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  return new Vector3().crossVectors(direction, helper).normalize();
}

/**
 * A smooth lock of hair: a tube down `points` (a Catmull-Rom spline through
 * them) whose radius at `t` (0 at the root, 1 at the tip) is `radius(t)`,
 * closed at both ends — a tail that puffs out past its tie, a strand that
 * thins to a wisp. Where a tail of beads shows its beads, a lock is one
 * smooth surface (its rings are carried down the curve by parallel
 * transport, so it never twists).
 */
export function createHairLockGeometry(
  points: readonly Vector3[],
  radius: (t: number) => number,
  segments: number = 32,
  radial: number = 10,
): BufferGeometry {
  const curve = sampleHairCurve(points);
  const positions: number[] = [];
  const indices: number[] = [];
  const centers: Vector3[] = [];
  const tangents: Vector3[] = [];
  for (let ring = 0; ring <= segments; ring++) {
    const t: number = ring / segments;
    centers.push(curve(t));
    tangents.push(
      curve(Math.min(1, t + 0.005))
        .sub(curve(Math.max(0, t - 0.005)))
        .normalize(),
    );
  }

  let normal: Vector3 = perpendicular(tangents[0]!);
  for (let ring = 0; ring <= segments; ring++) {
    const tangent: Vector3 = tangents[ring]!;
    normal = normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    const binormal: Vector3 = new Vector3().crossVectors(tangent, normal);
    const r: number = radius(ring / segments);
    for (let step = 0; step < radial; step++) {
      const angle: number = (step / radial) * Math.PI * 2;
      const point: Vector3 = centers[ring]!
        .clone()
        .addScaledVector(normal, r * Math.cos(angle))
        .addScaledVector(binormal, r * Math.sin(angle));
      positions.push(point.x, point.y, point.z);
    }
  }
  for (let ring = 0; ring < segments; ring++) {
    for (let step = 0; step < radial; step++) {
      const a: number = ring * radial + step;
      const a1: number = ring * radial + ((step + 1) % radial);
      indices.push(a, a1, a + radial, a1, a1 + radial, a + radial);
    }
  }

  // Round off both ends: the root just behind its first ring, the tip a
  // little past its last
  const root: Vector3 = centers[0]!.clone().addScaledVector(tangents[0]!, -radius(0) * ROOT_CAP);
  const tip: Vector3 = centers[segments]!
    .clone()
    .addScaledVector(tangents[segments]!, radius(1) * TIP_CAP);
  const rootIndex: number = positions.length / 3;
  positions.push(root.x, root.y, root.z, tip.x, tip.y, tip.z);
  const last: number = segments * radial;
  for (let step = 0; step < radial; step++) {
    const next: number = (step + 1) % radial;
    indices.push(rootIndex, next, step);
    indices.push(rootIndex + 1, last + step, last + next);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
