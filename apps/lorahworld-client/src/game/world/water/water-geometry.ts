// water-geometry.ts
//
// The render geometry of the water over a heightfield tile: a flat grid at
// the water's level over every block column whose ground dips beneath it,
// each vertex carrying how deep the water stands there (negative where the
// ground rises above the surface along the shore — the terrain hides the
// water there, and the shader fades the waterline in). Frozen water is the
// same sheet, drawn as ice. Pure (no three.js), so it is unit-tested.

import {
  heightfieldCellGround,
  heightfieldVertexHeight,
  hasHeightfieldGrid,
  type HeightfieldTerrainDefinition,
} from "@lorahworld/common/Terrain";
import { TERRAIN_TEXTURE_WORLD_SPAN } from "../textures/pixel-textures";

export interface IWaterGeometry {
  /** The water's surface height. */
  level: number;
  frozen: boolean;
  /** Grid vertices (x, level, z), the tile's own vertex grid. */
  positions: Float32Array;
  /** Water depth at each vertex: the level less the ground's height. */
  depths: Float32Array;
  /** World-space texture coordinates (for the ice). */
  uvs: Float32Array;
  /** Two triangles per wet block column, counter-clockwise from above. */
  indices: Uint32Array;
}

/** The water over a tile, or null where there is none to draw. */
export function buildWaterGeometry(terrain: HeightfieldTerrainDefinition): IWaterGeometry | null {
  const water = terrain.water;
  if (!water || !hasHeightfieldGrid(terrain) || terrain.origin[1] >= water.level) {
    return null;
  }
  const { width, length } = terrain;
  const [ox, , oz] = terrain.origin;
  const stride = width + 1;
  const vertices = stride * (length + 1);
  const positions = new Float32Array(vertices * 3);
  const depths = new Float32Array(vertices);
  const uvs = new Float32Array(vertices * 2);
  for (let j = 0; j <= length; j++) {
    for (let i = 0; i <= width; i++) {
      const v = j * stride + i;
      positions.set([ox + i, water.level, oz + j], v * 3);
      depths[v] = water.level - heightfieldVertexHeight(terrain, i, j);
      uvs.set([(ox + i) / TERRAIN_TEXTURE_WORLD_SPAN, (oz + j) / TERRAIN_TEXTURE_WORLD_SPAN], v * 2);
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < length; j++) {
    for (let i = 0; i < width; i++) {
      if (heightfieldCellGround(terrain, i, j).min >= water.level) {
        continue; // dry column
      }
      const nw = j * stride + i;
      const ne = nw + 1;
      const sw = nw + stride;
      const se = sw + 1;
      indices.push(nw, sw, se, nw, se, ne);
    }
  }
  return {
    level: water.level,
    frozen: water.frozen,
    positions,
    depths,
    uvs,
    indices: Uint32Array.from(indices),
  };
}
