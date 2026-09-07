import { type BufferGeometry, Vector3 } from "three";
import { HAIR_INNER_RADIUS, headDirection } from "./head-space";
import type { Hairline, ShellRadius } from "./hairline";
import { buildSolidSheet, type Grid } from "./solid-sheet";

export interface HairShellOptions {
  /** Outer radius of the shell, per point on the head. */
  radius: ShellRadius;
  /** Where the shell stops, per azimuth. */
  hairline: Hairline;
  /**
   * Restrict the shell to one arc of azimuths (radians, `from` < `to`), for
   * a strip rather than a full cap. Defaults to all the way around.
   */
  arc?: { from: number; to: number };
  /** Rows of quads from the crown to the hairline. */
  rows?: number;
  /** Columns of quads around the head. */
  columns?: number;
}

/**
 * A cap of hair over the head: a shell from the crown down to the `hairline`,
 * with a wall along its edge so the cut looks solid.
 */
export function createHairShellGeometry({
  radius,
  hairline,
  arc,
  rows = 12,
  columns = 36,
}: HairShellOptions): BufferGeometry {
  // A full cap starts (and seams) at the nape, where nobody looks closely.
  const from: number = arc?.from ?? Math.PI;
  const to: number = arc?.to ?? Math.PI * 3;
  const wrapColumns: boolean = arc === undefined;

  const outer: Grid = [];
  const inner: Grid = [];

  for (let i = 0; i <= rows; i++) {
    const outerRow: Vector3[] = [];
    const innerRow: Vector3[] = [];
    for (let j = 0; j <= columns; j++) {
      const phi: number = from + ((to - from) * j) / columns;
      const theta: number = (hairline(phi) * i) / rows;
      const direction: Vector3 = headDirection(theta, phi);
      outerRow.push(direction.clone().multiplyScalar(radius(theta, phi)));
      innerRow.push(direction.clone().multiplyScalar(HAIR_INNER_RADIUS));
    }
    outer.push(outerRow);
    inner.push(innerRow);
  }

  // The first row is the crown, where every column meets at one point: there
  // is no edge to close.
  return buildSolidSheet(outer, inner, { wrapColumns, closeStart: false });
}
