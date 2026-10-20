// barrier-shell-geometry.ts
//
// The barrier's honeycomb bubble: a unit sphere tiled with hexagons (and
// the twelve pentagons a sphere cannot do without), a little apart so the
// seams between them read as a lattice of light — a Goldberg polyhedron,
// the dual of a once-subdivided icosahedron. Pure math builds the cells;
// one cached geometry holds them all, so a barrier is a single draw.

import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

export interface IHexShellCell {
  /** The cell's centre on the unit sphere. */
  readonly center: Vector3;
  /** Its corners on the unit sphere, in winding order (6, or 5 for a pentagon). */
  readonly corners: readonly Vector3[];
}

/** How much of the room between cells a cell fills (the rest is seam). */
export const HEX_SHELL_TILE_FILL = 0.84;

/** The 12 corners of an icosahedron and its 30 edge midpoints, on the unit sphere. */
export function icosphereCellCenters(): Vector3[] {
  const golden: number = (1 + Math.sqrt(5)) / 2;
  const base: Vector3[] = [
    [-1, golden, 0], [1, golden, 0], [-1, -golden, 0], [1, -golden, 0],
    [0, -1, golden], [0, 1, golden], [0, -1, -golden], [0, 1, -golden],
    [golden, 0, -1], [golden, 0, 1], [-golden, 0, -1], [-golden, 0, 1],
  ].map(([x, y, z]) => new Vector3(x, y, z).normalize());
  // Edges join the corners closest together
  const edgeAngle: number = Math.min(
    ...base.slice(1).map((corner) => corner.angleTo(base[0]!)),
  );
  const midpoints: Vector3[] = [];
  for (let a = 0; a < base.length; a++) {
    for (let b = a + 1; b < base.length; b++) {
      if (Math.abs(base[a]!.angleTo(base[b]!) - edgeAngle) < 1e-6) {
        midpoints.push(base[a]!.clone().add(base[b]!).normalize());
      }
    }
  }
  return [...base, ...midpoints];
}

/** Every cell of the bubble, pentagons first (at the icosahedron's corners). */
export function buildHexShellCells(fill: number = HEX_SHELL_TILE_FILL): IHexShellCell[] {
  const centers: Vector3[] = icosphereCellCenters();
  return centers.map((center, index): IHexShellCell => {
    const sides: number = index < 12 ? 5 : 6;
    const neighbours: Vector3[] = centers
      .filter((other) => other !== center)
      .sort((a, b) => center.angleTo(a) - center.angleTo(b));
    const spacing: number = center.angleTo(neighbours[0]!);
    // A corner reaches far enough that the flats nearly meet the neighbours'
    const reach: number = ((spacing / 2) * fill) / Math.cos(Math.PI / sides);
    // Turn the cell so a flat faces its nearest neighbour
    const u: Vector3 = neighbours[0]!.clone().sub(center.clone().multiplyScalar(center.dot(neighbours[0]!))).normalize();
    const v: Vector3 = center.clone().cross(u).normalize();
    const corners: Vector3[] = Array.from({ length: sides }, (_, corner) => {
      const angle: number = Math.PI / sides + (corner / sides) * Math.PI * 2;
      const tangent: Vector3 = u.clone().multiplyScalar(Math.cos(angle)).add(v.clone().multiplyScalar(Math.sin(angle)));
      return center.clone().multiplyScalar(Math.cos(reach)).add(tangent.multiplyScalar(Math.sin(reach))).normalize();
    });
    return { center, corners };
  });
}

/** The cells as one triangle-fan geometry on the unit sphere (normals pointing out). */
export function createHexShellGeometry(fill: number = HEX_SHELL_TILE_FILL): BufferGeometry {
  const positions: number[] = [];
  for (const { center, corners } of buildHexShellCells(fill)) {
    for (let corner = 0; corner < corners.length; corner++) {
      const a: Vector3 = corners[corner]!;
      const b: Vector3 = corners[(corner + 1) % corners.length]!;
      // Wound so each face looks outward
      positions.push(center.x, center.y, center.z, a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  // On a unit sphere, a point is its own outward normal
  geometry.setAttribute("normal", new Float32BufferAttribute(positions.slice(), 3));
  geometry.computeBoundingSphere();
  return geometry;
}

let sharedHexShellGeometry: BufferGeometry | null = null;

/** The one bubble geometry every barrier draws, built on first use. */
export function getHexShellGeometry(): BufferGeometry {
  sharedHexShellGeometry ??= createHexShellGeometry();
  return sharedHexShellGeometry;
}
