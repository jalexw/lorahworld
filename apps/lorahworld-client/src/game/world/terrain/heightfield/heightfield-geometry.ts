// heightfield-geometry.ts
//
// The render geometry of a smooth heightfield tile (see
// `@lorahworld/common/Terrain` heightfield): every block column becomes a
// quad of its own four vertices — so each column can show its own material
// (sand along the shore, rock on steep slopes, the tile's own surface
// elsewhere) — drawn in material groups, one draw call per material. The
// normals come from the whole vertex grid, the apron included, by central
// differences, so a vertex shared with a neighbouring tile gets exactly the
// normal the neighbour gives it: the light runs smoothly across tile
// borders. Pure (no three.js), so it is unit-tested.

import type { HeightfieldTerrainDefinition, TerrainType } from "@lorahworld/common/Terrain";
import {
  heightfieldCellTerrainType,
  heightfieldVertexHeight,
  hasHeightfieldGrid,
} from "@lorahworld/common/Terrain";
import { TERRAIN_TEXTURE_WORLD_SPAN } from "../../textures/pixel-textures/pixel-image";

export interface IHeightfieldMaterialGroup {
  terrain_type: TerrainType;
  /** First index of the group in `indices`. */
  start: number;
  /** How many indices the group draws. */
  count: number;
}

export interface IHeightfieldGeometry {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  groups: IHeightfieldMaterialGroup[];
}

/** The unit normal of the ground at footprint vertex (i, j), from its four neighbours. */
export function heightfieldVertexNormal(
  terrain: HeightfieldTerrainDefinition,
  i: number,
  j: number,
): [number, number, number] {
  // Central differences over one vertex either side (2 world units)
  const dx = heightfieldVertexHeight(terrain, i + 1, j) - heightfieldVertexHeight(terrain, i - 1, j);
  const dz = heightfieldVertexHeight(terrain, i, j + 1) - heightfieldVertexHeight(terrain, i, j - 1);
  const nx = 0 - dx;
  const ny = 2;
  const nz = 0 - dz;
  const length = Math.hypot(nx, ny, nz);
  return [nx / length, ny / length, nz / length];
}

/**
 * Which diagonal splits block column (i, j): the one between its two
 * corners nearer in height, so ridges and valleys fold along the shorter
 * fall instead of being cut across.
 */
function splitsAlongNorthWestDiagonal(
  terrain: HeightfieldTerrainDefinition,
  i: number,
  j: number,
): boolean {
  const nw_se = Math.abs(
    heightfieldVertexHeight(terrain, i, j) - heightfieldVertexHeight(terrain, i + 1, j + 1),
  );
  const ne_sw = Math.abs(
    heightfieldVertexHeight(terrain, i + 1, j) - heightfieldVertexHeight(terrain, i, j + 1),
  );
  return nw_se <= ne_sw;
}

/** The tile's render geometry, or null when its grid is malformed. */
export function buildHeightfieldGeometry(
  terrain: HeightfieldTerrainDefinition,
): IHeightfieldGeometry | null {
  if (!hasHeightfieldGrid(terrain)) {
    return null;
  }
  const { width, length } = terrain;
  const [ox, , oz] = terrain.origin;
  const cells = width * length;
  const positions = new Float32Array(cells * 4 * 3);
  const normals = new Float32Array(cells * 4 * 3);
  const uvs = new Float32Array(cells * 4 * 2);
  // The four corners of a column, in the order its vertices are written
  const corners: readonly [number, number][] = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  const triangles = new Map<TerrainType, number[]>();
  let vertex = 0;
  for (let j = 0; j < length; j++) {
    for (let i = 0; i < width; i++) {
      const first = vertex;
      for (const [ci, cj] of corners) {
        const vi = i + ci;
        const vj = j + cj;
        const x = ox + vi;
        const z = oz + vj;
        positions.set([x, heightfieldVertexHeight(terrain, vi, vj), z], vertex * 3);
        normals.set(heightfieldVertexNormal(terrain, vi, vj), vertex * 3);
        // World-space texture mapping, like the flat tiles: seamless
        uvs.set([x / TERRAIN_TEXTURE_WORLD_SPAN, z / TERRAIN_TEXTURE_WORLD_SPAN], vertex * 2);
        vertex++;
      }
      const nw = first;
      const ne = first + 1;
      const sw = first + 2;
      const se = first + 3;
      const type = heightfieldCellTerrainType(terrain, i, j);
      let list = triangles.get(type);
      if (!list) {
        list = [];
        triangles.set(type, list);
      }
      // Counter-clockwise seen from above (+y)
      if (splitsAlongNorthWestDiagonal(terrain, i, j)) {
        list.push(nw, sw, se, nw, se, ne);
      } else {
        list.push(nw, sw, ne, ne, sw, se);
      }
    }
  }
  const indices = new Uint32Array(cells * 6);
  const groups: IHeightfieldMaterialGroup[] = [];
  let start = 0;
  for (const [terrain_type, list] of triangles) {
    indices.set(list, start);
    groups.push({ terrain_type, start, count: list.length });
    start += list.length;
  }
  return { positions, normals, uvs, indices, groups };
}
