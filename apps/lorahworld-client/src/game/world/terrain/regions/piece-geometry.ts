// piece-geometry.ts
//
// The render geometry of one terrain piece, in the one shape every kind
// shares so a region can merge them (`merge-geometry.ts`): positions,
// normals and world-space UVs, indexed triangles, and the runs of indices
// each material draws. A smooth heightfield tile is its block columns
// (`heightfield/heightfield-geometry.ts`); a flat tile, a ramp or a cliff
// face is one planar quad. Pure (no three.js); each piece's geometry is
// cached by its definition, which is immutable in the terrain store, so
// re-merging a region is a copy rather than a rebuild.

import {
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type FlatTerrainDefinition,
  type HeightfieldTerrainDefinition,
  type RampTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  cliffFaceCorners,
  terrainSurfaceCornerHeights,
} from "@lorahworld/common/TerrainGeometry";
import { TERRAIN_TEXTURE_WORLD_SPAN } from "../../textures/pixel-textures/pixel-image";
import { buildHeightfieldGeometry } from "../heightfield/heightfield-geometry";
import {
  terrainCliffMaterialKey,
  terrainSurfaceMaterialKey,
  type TerrainMaterialKey,
} from "../terrain-material-keys";

export interface ITerrainGeometryGroup {
  material: TerrainMaterialKey;
  /** First index of the group in `indices`. */
  start: number;
  /** How many indices the group draws. */
  count: number;
}

export interface ITerrainGeometry {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  /** Runs of `indices` by material, covering every index once. */
  groups: ITerrainGeometryGroup[];
}

type TVec3 = readonly [number, number, number];
type TVec2 = readonly [number, number];

/**
 * A planar quad: corners ordered so (a, b, c) and (c, b, d) are
 * counter-clockwise seen from the side its normal points to.
 */
function quadGeometry(
  corners: readonly [TVec3, TVec3, TVec3, TVec3],
  uvs: readonly [TVec2, TVec2, TVec2, TVec2],
  material: TerrainMaterialKey,
): ITerrainGeometry {
  const [a, b, c] = corners;
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cross = [
    ab[1]! * ac[2]! - ab[2]! * ac[1]!,
    ab[2]! * ac[0]! - ab[0]! * ac[2]!,
    ab[0]! * ac[1]! - ab[1]! * ac[0]!,
  ];
  const magnitude: number = Math.hypot(cross[0]!, cross[1]!, cross[2]!);
  // The quad is planar, so every vertex shares one face normal
  const normal: TVec3 =
    magnitude === 0 ? [0, 1, 0] : [cross[0]! / magnitude, cross[1]! / magnitude, cross[2]! / magnitude];
  return {
    positions: new Float32Array(corners.flat()),
    normals: new Float32Array([normal, normal, normal, normal].flat()),
    uvs: new Float32Array(uvs.flat()),
    indices: new Uint32Array([0, 1, 2, 2, 1, 3]),
    groups: [{ material, start: 0, count: 6 }],
  };
}

/**
 * A flat tile or ramp, its texture projected from above in world space
 * (u = x, v = z) so the pattern runs seamlessly across tiles; ramps get a
 * slight foreshortening, invisible at their pitch.
 */
function surfaceGeometry(terrain: FlatTerrainDefinition | RampTerrainDefinition): ITerrainGeometry {
  const [ox, , oz] = terrain.origin;
  const { north_west, north_east, south_west, south_east } = terrainSurfaceCornerHeights(terrain);
  const s: number = TERRAIN_TEXTURE_WORLD_SPAN;
  const x1: number = ox + terrain.width;
  const z1: number = oz + terrain.length;
  return quadGeometry(
    [
      [ox, north_west, oz],
      [ox, south_west, z1],
      [x1, north_east, oz],
      [x1, south_east, z1],
    ],
    [
      [ox / s, oz / s],
      [ox / s, z1 / s],
      [x1 / s, oz / s],
      [x1 / s, z1 / s],
    ],
    terrainSurfaceMaterialKey(terrain.terrain_type),
  );
}

/**
 * A cliff face, projected from the side: u runs along the face (by the
 * world position along its axis, so adjoining faces continue each other's
 * pattern), v is the world height.
 */
function cliffGeometry(terrain: CliffTerrainDefinition): ITerrainGeometry {
  const { bottom_start, bottom_end, top_start, top_end } = cliffFaceCorners(terrain);
  const s: number = TERRAIN_TEXTURE_WORLD_SPAN;
  const uv = (corner: TVec3): TVec2 => [(corner[0] + corner[2]) / s, corner[1] / s];
  return quadGeometry(
    [bottom_start, bottom_end, top_start, top_end],
    [uv(bottom_start), uv(bottom_end), uv(top_start), uv(top_end)],
    terrainCliffMaterialKey(terrain.terrain_type),
  );
}

function heightfieldGeometry(terrain: HeightfieldTerrainDefinition): ITerrainGeometry | null {
  const built = buildHeightfieldGeometry(terrain);
  if (!built) {
    return null;
  }
  return {
    ...built,
    groups: built.groups.map(({ terrain_type, start, count }) => ({
      material: terrainSurfaceMaterialKey(terrain_type),
      start,
      count,
    })),
  };
}

/** A terrain piece's geometry, or null when it has nothing to draw. */
export function buildTerrainPieceGeometry(terrain: TerrainDefinition): ITerrainGeometry | null {
  if (terrain.geometry_type === "heightfield") {
    return heightfieldGeometry(terrain);
  }
  if (isSurfaceTerrainDefinition(terrain)) {
    return surfaceGeometry(terrain);
  }
  return cliffGeometry(terrain);
}

const pieceGeometries = new WeakMap<TerrainDefinition, ITerrainGeometry | null>();

/** `buildTerrainPieceGeometry`, built once per definition. */
export function terrainPieceGeometry(terrain: TerrainDefinition): ITerrainGeometry | null {
  if (!pieceGeometries.has(terrain)) {
    pieceGeometries.set(terrain, buildTerrainPieceGeometry(terrain));
  }
  return pieceGeometries.get(terrain) ?? null;
}
