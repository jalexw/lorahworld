// apply-terrain-stroke.ts
//
// A stroke of the terrain brush laid over smooth ground tiles: the heights
// it moves (`brush-stroke-heights.ts`) written into every tile that holds
// the vertices — its own footprint's, and the apron its neighbours'
// borders are shaded from — so the ground runs on across chunk borders
// with no seam. Tiles are definitions the stores and caches key on, so a
// changed tile comes back as a new object; untouched ones are not
// returned. Pure.

import type { HeightfieldTerrainDefinition } from "@/Terrain/Terrain";
import {
  HEIGHTFIELD_APRON,
  hasHeightfieldGrid,
  heightfieldGridStride,
  heightfieldGroundHeightAt,
  heightfieldMinHeight,
  heightfieldVertexHeight,
} from "@/Terrain/heightfield/heightfield-grid";
import type { ITerrainBrushStroke } from "./TerrainBrush";
import {
  brushStrokeHeights,
  vertexKey,
  type TVertexHeightLookup,
  type TVertexKey,
} from "./brush-stroke-heights";

export interface ITerrainStrokeResult {
  /** The tiles whose heights moved, each as a new definition. */
  readonly tiles: HeightfieldTerrainDefinition[];
  /** The vertices that moved and their new heights. */
  readonly moved: ReadonlyMap<TVertexKey, number>;
}

/** The ground height at every lattice vertex the tiles' footprints hold (shared borders agree). */
function footprintVertexHeights(tiles: readonly HeightfieldTerrainDefinition[]): TVertexHeightLookup {
  const heights = new Map<TVertexKey, number>();
  for (const tile of tiles) {
    if (!hasHeightfieldGrid(tile)) {
      continue;
    }
    const [ox, , oz] = tile.origin;
    for (let j = 0; j <= tile.length; j++) {
      for (let i = 0; i <= tile.width; i++) {
        heights.set(vertexKey(ox + i, oz + j), heightfieldVertexHeight(tile, i, j));
      }
    }
  }
  return (x, z) => heights.get(vertexKey(x, z)) ?? null;
}

/** The tile with the moved vertices its grid holds (apron included) written in, or null if it holds none. */
function withMovedVertices(
  tile: HeightfieldTerrainDefinition,
  moved: ReadonlyMap<TVertexKey, number>,
): HeightfieldTerrainDefinition | null {
  if (!hasHeightfieldGrid(tile)) {
    return null;
  }
  const [ox, , oz] = tile.origin;
  const stride: number = heightfieldGridStride(tile.width);
  let heights: number[] | null = null;
  for (let j = -HEIGHTFIELD_APRON; j <= tile.length + HEIGHTFIELD_APRON; j++) {
    for (let i = -HEIGHTFIELD_APRON; i <= tile.width + HEIGHTFIELD_APRON; i++) {
      const height: number | undefined = moved.get(vertexKey(ox + i, oz + j));
      if (height === undefined) {
        continue;
      }
      heights ??= [...tile.heights];
      heights[(j + HEIGHTFIELD_APRON) * stride + i + HEIGHTFIELD_APRON] = height;
    }
  }
  if (!heights) {
    return null;
  }
  const next: HeightfieldTerrainDefinition = { ...tile, origin: [ox, tile.origin[1], oz], heights };
  next.origin[1] = heightfieldMinHeight(next);
  return next;
}

/** The ground at a point of the tiles (the highest that holds it), or null over none. */
function groundAt(tiles: readonly HeightfieldTerrainDefinition[], x: number, z: number): number | null {
  let highest: number | null = null;
  for (const tile of tiles) {
    const height: number | null = heightfieldGroundHeightAt(tile, x, z);
    if (height !== null && (highest === null || height > highest)) {
      highest = height;
    }
  }
  return highest;
}

/**
 * Lay a stroke over the tiles it reaches (pass every smooth tile within a
 * block of the brush, so the aprons beside it are kept in step). Null when
 * there is no smooth ground under the brush's middle — nothing a stroke
 * could shape.
 */
export function applyTerrainStroke(
  tiles: readonly HeightfieldTerrainDefinition[],
  stroke: ITerrainBrushStroke,
): ITerrainStrokeResult | null {
  const center: number | null = groundAt(tiles, stroke.center[0], stroke.center[1]);
  if (center === null) {
    return null;
  }
  const moved = brushStrokeHeights(stroke, footprintVertexHeights(tiles), center);
  if (!moved) {
    return null;
  }
  const changed: HeightfieldTerrainDefinition[] = [];
  for (const tile of tiles) {
    const next = moved.size > 0 ? withMovedVertices(tile, moved) : null;
    if (next) {
      changed.push(next);
    }
  }
  return { tiles: changed, moved };
}
