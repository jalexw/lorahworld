import { BufferAttribute, type BufferGeometry } from "three";
import { FABRIC_TILE_SPAN } from "./fabric";

/**
 * Texture coordinates for cloth, in tiles of a fabric print
 * ({@link FABRIC_TILE_SPAN}): a print is the same size wherever it is
 * worn, its motifs stand upright, and its columns are centred down the
 * front. The garments are lofts and lathes, so the coordinates come from
 * their own rows — round each ring by its arc length, up it by height — and
 * the seam, where the print meets itself out of step, is where the
 * garment's own seam is: down the back, or the inside of a sleeve.
 */

/** Where across a tile the front of a garment falls: on a motif's column. */
const FRONT_U: number = 0.25;

/**
 * UVs for a loft built as rows of `columns` vertices each (positions
 * `[x, y, z, …]`), every row starting and ending at its seam: `u` is the
 * arc length round the row from the vertex at `frontColumn` (centred on
 * {@link FRONT_U}), `v` is `vOf(row, index)` (in rig units, upward) — the
 * vertex's own height when omitted. Vertices beyond the rows (a cap's
 * centre) take the front's `u` and their own height.
 */
export function createLoftFabricUVs(
  positions: ArrayLike<number>,
  columns: number,
  frontColumn: number,
  vOf: (row: number, index: number) => number = (_row, index) => positions[index * 3 + 1]!,
): Float32Array {
  const count: number = positions.length / 3;
  const rows: number = Math.floor(count / columns);
  const uvs = new Float32Array(count * 2);
  const arc: number[] = new Array<number>(columns).fill(0);
  for (let row = 0; row < rows; row++) {
    const base: number = row * columns;
    for (let column = 1; column < columns; column++) {
      const a: number = (base + column - 1) * 3;
      const b: number = (base + column) * 3;
      arc[column] =
        arc[column - 1]! + Math.hypot(positions[b]! - positions[a]!, positions[b + 2]! - positions[a + 2]!);
    }
    const front: number = arc[frontColumn]!;
    for (let column = 0; column < columns; column++) {
      uvs[(base + column) * 2] = (arc[column]! - front) / FABRIC_TILE_SPAN + FRONT_U;
      uvs[(base + column) * 2 + 1] = vOf(row, base + column) / FABRIC_TILE_SPAN;
    }
  }
  for (let index = rows * columns; index < count; index++) {
    uvs[index * 2] = FRONT_U;
    uvs[index * 2 + 1] = positions[index * 3 + 1]! / FABRIC_TILE_SPAN;
  }
  return uvs;
}

/**
 * Rescale the UVs three's lathes and spheres come with (0–1 round, 0–1
 * along) into print tiles: round the part a whole number of tiles, so its
 * seam lines up, and along it by `length` — measured downward from its top
 * when `downward` (a limb hanging from its joint), so the print stands up.
 */
export function scaleTurnedFabricUVs(
  geometry: BufferGeometry,
  circumference: number,
  length: number,
  downward: boolean,
): BufferGeometry {
  const uv = geometry.getAttribute("uv");
  if (!uv) {
    return geometry;
  }
  const around: number = Math.max(1, Math.round(circumference / FABRIC_TILE_SPAN));
  const along: number = length / FABRIC_TILE_SPAN;
  const scaled = new Float32Array(uv.count * 2);
  for (let index = 0; index < uv.count; index++) {
    scaled[index * 2] = uv.getX(index) * around;
    scaled[index * 2 + 1] = (downward ? -uv.getY(index) : uv.getY(index)) * along;
  }
  geometry.setAttribute("uv", new BufferAttribute(scaled, 2));
  return geometry;
}
