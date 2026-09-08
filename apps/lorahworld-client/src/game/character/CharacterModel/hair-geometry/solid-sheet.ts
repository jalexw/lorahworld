import { BufferAttribute, BufferGeometry, type Vector3 } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** A `[row][column]` grid of points, the raw material of a solid sheet. */
export type Grid = Vector3[][];

export interface SolidSheetOptions {
  /**
   * The grid's last column meets its first (a shell all the way around the
   * head), so no side walls are needed.
   */
  wrapColumns?: boolean;
  /** Close the first row's edge with a wall between the outer and inner sheets. */
  closeStart?: boolean;
  /** Close the last row's edge with a wall between the outer and inner sheets. */
  closeEnd?: boolean;
}

/**
 * Build a solid slab from two sheets of points laid out on the same
 * `[row][column]` grid: the outer sheet (facing away from the head), the
 * inner sheet (facing back toward it, wound the other way) and walls joining
 * their open edges, so the slab has no visible open edge from any angle.
 *
 * The outer sheet is wound so that its normal is `(next row - here) ×
 * (next column - here)`: with rows going down the head and columns going
 * around it (increasing `phi`), that faces outward.
 */
export function buildSolidSheet(
  outer: Grid,
  inner: Grid,
  { wrapColumns = false, closeStart = true, closeEnd = true }: SolidSheetOptions = {},
): BufferGeometry {
  const rows: number = outer.length;
  const columns: number = outer[0]?.length ?? 0;
  if (rows < 2 || columns < 2 || inner.length !== rows) {
    throw new Error("A solid sheet needs at least a 2x2 grid on both sheets!");
  }

  const positions: number[] = [];
  const indices: number[] = [];

  function push(point: Vector3): number {
    positions.push(point.x, point.y, point.z);
    return positions.length / 3 - 1;
  }

  const outerIndex: number[][] = outer.map((row) => row.map(push));
  const innerIndex: number[][] = inner.map((row) => row.map(push));

  function quad(a: number, b: number, c: number, d: number): void {
    // a—c
    // |  |
    // b—d
    indices.push(a, b, c, b, d, c);
  }

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < columns - 1; j++) {
      const o = outerIndex;
      const n = innerIndex;
      quad(o[i]![j]!, o[i + 1]![j]!, o[i]![j + 1]!, o[i + 1]![j + 1]!);
      // The inner sheet faces the other way.
      quad(n[i]![j]!, n[i]![j + 1]!, n[i + 1]![j]!, n[i + 1]![j + 1]!);
    }
  }

  if (closeEnd) {
    const o = outerIndex[rows - 1]!;
    const n = innerIndex[rows - 1]!;
    for (let j = 0; j < columns - 1; j++) {
      quad(o[j]!, n[j]!, o[j + 1]!, n[j + 1]!);
    }
  }

  if (closeStart) {
    const o = outerIndex[0]!;
    const n = innerIndex[0]!;
    for (let j = 0; j < columns - 1; j++) {
      quad(o[j]!, o[j + 1]!, n[j]!, n[j + 1]!);
    }
  }

  if (!wrapColumns) {
    for (let i = 0; i < rows - 1; i++) {
      const oFirst = outerIndex[i]![0]!;
      const oFirstNext = outerIndex[i + 1]![0]!;
      const nFirst = innerIndex[i]![0]!;
      const nFirstNext = innerIndex[i + 1]![0]!;
      quad(oFirst, nFirst, oFirstNext, nFirstNext);

      const oLast = outerIndex[i]![columns - 1]!;
      const oLastNext = outerIndex[i + 1]![columns - 1]!;
      const nLast = innerIndex[i]![columns - 1]!;
      const nLastNext = innerIndex[i + 1]![columns - 1]!;
      quad(oLast, oLastNext, nLast, nLastNext);
    }
  }

  const raw = new BufferGeometry();
  raw.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  raw.setIndex(indices);
  // Weld the duplicated wrap column (and the crown's stacked pole points) so
  // the smoothed normals agree across the seam instead of showing a line.
  const geometry: BufferGeometry = mergeVertices(raw);
  raw.dispose();
  geometry.computeVertexNormals();
  return geometry;
}
