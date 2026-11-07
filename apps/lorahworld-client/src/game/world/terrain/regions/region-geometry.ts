// region-geometry.ts
//
// Everything one terrain region draws, as plain typed arrays: its pieces'
// ground merged into one geometry with one index group per material, the
// open water over its tiles, and the sheet of ice — each with the bounding
// sphere three.js would otherwise compute on the main thread. Pure (no
// three.js, no DOM), so it runs in the terrain worker
// (`region-geometry.worker.ts`) as well as inline where there is no worker
// (`region-geometry-builder.ts`); `region-meshes.ts` wraps the arrays as
// buffer geometries without copying them.
//
// Every array of a merged region is freshly allocated, never a cached
// piece's own, so the worker can transfer them (`regionGeometryTransfers`)
// without detaching the pieces it keeps for the next merge.

import {
  isHeightfieldTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import { buildWaterGeometries, type IWaterGeometry } from "../../water/water-geometry";
import { mergeTerrainGeometries, mergeWaterGeometries } from "./merge-geometry";
import { buildTerrainPieceGeometry, type ITerrainGeometry } from "./piece-geometry";
import { boundingSphereOf, type IBoundingSphere } from "./bounding-sphere";

/** One piece's share of its region: its ground and the water sheets over it. */
export interface IRegionPieceGeometry {
  ground: ITerrainGeometry | null;
  waters: readonly IWaterGeometry[];
}

export interface IRegionGroundGeometry extends ITerrainGeometry {
  bounds: IBoundingSphere;
}

/** Open water: positions and each vertex's depth (the shader's shoreline fade). */
export interface IRegionWaterGeometry {
  positions: Float32Array;
  depths: Float32Array;
  indices: Uint32Array;
  bounds: IBoundingSphere;
}

/** Ice: a flat sheet facing up, textured in world space. */
export interface IRegionIceGeometry {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  bounds: IBoundingSphere;
}

export interface IRegionGeometry {
  ground: IRegionGroundGeometry | null;
  water: IRegionWaterGeometry | null;
  ice: IRegionIceGeometry | null;
}

/** A piece's ground and water, built from its definition. */
export function buildRegionPieceGeometry(piece: TerrainDefinition): IRegionPieceGeometry {
  return {
    ground: buildTerrainPieceGeometry(piece),
    waters: isHeightfieldTerrainDefinition(piece) && piece.water ? buildWaterGeometries(piece) : [],
  };
}

const pieceGeometries = new WeakMap<TerrainDefinition, IRegionPieceGeometry>();

/**
 * `buildRegionPieceGeometry`, built once per definition (definitions are
 * immutable in the terrain store) — the inline path's cache; the worker
 * keeps its own by handle (`region-piece-sync.ts`).
 */
export function regionPieceGeometry(piece: TerrainDefinition): IRegionPieceGeometry {
  let geometry = pieceGeometries.get(piece);
  if (!geometry) {
    geometry = buildRegionPieceGeometry(piece);
    pieceGeometries.set(piece, geometry);
  }
  return geometry;
}

/** An upward normal for every vertex of a flat sheet. */
function upwardNormals(vertices: number): Float32Array {
  const normals = new Float32Array(vertices * 3);
  for (let v = 1; v < normals.length; v += 3) {
    normals[v] = 1;
  }
  return normals;
}

/** The region's pieces merged: one ground geometry, one open water, one ice (null where none). */
export function mergeRegionGeometry(pieces: readonly IRegionPieceGeometry[]): IRegionGeometry {
  const grounds: ITerrainGeometry[] = [];
  const waters: IWaterGeometry[] = [];
  for (const piece of pieces) {
    if (piece.ground) {
      grounds.push(piece.ground);
    }
    waters.push(...piece.waters);
  }
  const ground = mergeTerrainGeometries(grounds);
  const { open, ice } = mergeWaterGeometries(waters);
  return {
    ground: ground ? { ...ground, bounds: boundingSphereOf(ground.positions) } : null,
    water: open
      ? {
          positions: open.positions,
          depths: open.depths,
          indices: open.indices,
          bounds: boundingSphereOf(open.positions),
        }
      : null,
    ice: ice
      ? {
          positions: ice.positions,
          normals: upwardNormals(ice.positions.length / 3),
          uvs: ice.uvs,
          indices: ice.indices,
          bounds: boundingSphereOf(ice.positions),
        }
      : null,
  };
}

/** A region's geometry straight from its definitions (each piece's part cached). */
export function buildRegionGeometry(pieces: readonly TerrainDefinition[]): IRegionGeometry {
  return mergeRegionGeometry(pieces.map(regionPieceGeometry));
}

/** The buffers a region's geometry can be transferred with (each array owns its own). */
export function regionGeometryTransfers(geometry: IRegionGeometry): ArrayBuffer[] {
  const arrays: (Float32Array | Uint32Array)[] = [];
  const { ground, water, ice } = geometry;
  if (ground) {
    arrays.push(ground.positions, ground.normals, ground.uvs, ground.indices);
  }
  if (water) {
    arrays.push(water.positions, water.depths, water.indices);
  }
  if (ice) {
    arrays.push(ice.positions, ice.normals, ice.uvs, ice.indices);
  }
  const buffers = new Set<ArrayBuffer>();
  for (const array of arrays) {
    buffers.add(array.buffer as ArrayBuffer);
  }
  return [...buffers];
}
