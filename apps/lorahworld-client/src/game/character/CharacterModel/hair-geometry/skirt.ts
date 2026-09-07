import { type BufferGeometry, Vector3 } from "three";
import { headDirection, horizontalDirection } from "./head-space";
import type { Hairline } from "./hairline";
import { buildSolidSheet, type Grid } from "./solid-sheet";

export interface HairSkirtOptions {
  /**
   * The skirt hangs around the back of the head, from this angle away from
   * the face (radians) on one side round to the same angle on the other, so
   * the face stays clear.
   */
  fromFace: number;
  /** Where the skirt's top edge attaches (normally the shell's hairline). */
  topTheta: Hairline;
  /** Radius the top edge attaches at (normally the shell's radius there). */
  topRadius: number;
  /** Height of the bottom edge in head space, per azimuth. */
  bottomY: (phi: number) => number;
  /** Horizontal distance of the bottom edge from the head's axis, per azimuth. */
  bottomRadius: (phi: number) => number;
  /**
   * How far the skirt bows outward halfway down, so it drapes over the neck
   * rather than hanging as a straight cone.
   */
  bulge?: number;
  /** Thickness of the slab, inward from its outer face. */
  thickness?: number;
  rows?: number;
  columns?: number;
}

/**
 * Hair hanging from the hairline down around the sides and back of the head:
 * a curved slab whose top edge follows the shell's edge and whose bottom edge
 * is wherever the style's length puts it.
 */
export function createHairSkirtGeometry({
  fromFace,
  topTheta,
  topRadius,
  bottomY,
  bottomRadius,
  bulge = 0,
  thickness = 0.06,
  rows = 8,
  columns = 28,
}: HairSkirtOptions): BufferGeometry {
  const outer: Grid = [];
  const inner: Grid = [];
  const from: number = fromFace;
  const to: number = Math.PI * 2 - fromFace;

  for (let i = 0; i <= rows; i++) {
    const t: number = i / rows;
    const outerRow: Vector3[] = [];
    const innerRow: Vector3[] = [];
    for (let j = 0; j <= columns; j++) {
      const phi: number = from + ((to - from) * j) / columns;
      const top: Vector3 = headDirection(topTheta(phi), phi).multiplyScalar(
        topRadius,
      );
      const bottom: Vector3 = horizontalDirection(phi)
        .multiplyScalar(bottomRadius(phi))
        .setY(bottomY(phi));
      const point: Vector3 = top.lerp(bottom, t);
      const horizontal: number = Math.hypot(point.x, point.z);
      const swell: number = 1 + (bulge * Math.sin(Math.PI * t)) / horizontal;
      const outerPoint = new Vector3(
        point.x * swell,
        point.y,
        point.z * swell,
      );
      const outerHorizontal: number = Math.hypot(outerPoint.x, outerPoint.z);
      const inward: number = Math.max(
        0.2,
        (outerHorizontal - thickness) / outerHorizontal,
      );
      outerRow.push(outerPoint);
      innerRow.push(
        new Vector3(outerPoint.x * inward, outerPoint.y, outerPoint.z * inward),
      );
    }
    outer.push(outerRow);
    inner.push(innerRow);
  }

  return buildSolidSheet(outer, inner);
}
