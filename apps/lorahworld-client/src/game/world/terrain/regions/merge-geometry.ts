// merge-geometry.ts
//
// One region's terrain as one geometry: its pieces' vertices one after
// another, and their triangles regrouped so each material draws once for
// the whole region instead of once per piece — the draw calls of a render
// distance fall from one or more per chunk to a few per region. The water
// over the region's tiles merges the same way, open water and ice apart
// (they draw with different materials). Pure (no three.js).

import type { IWaterGeometry } from "../../water/water-geometry";
import type { TerrainMaterialKey } from "../terrain-material-keys";
import type { ITerrainGeometry, ITerrainGeometryGroup } from "./piece-geometry";

interface IIndexRun {
  indices: Uint32Array;
  start: number;
  count: number;
  /** Where the run's piece's vertices start in the merged geometry. */
  base: number;
}

/**
 * Copy a run of indices into the merged list, offset to where its piece's
 * vertices landed; returns the next free slot. One monomorphic loop over
 * typed arrays — it runs for every index of every region merged.
 */
function copyOffsetIndices(target: Uint32Array, at: number, run: IIndexRun): number {
  const source: Uint32Array = run.indices;
  const base: number = run.base;
  const end: number = run.start + run.count;
  let next: number = at;
  for (let k = run.start; k < end; k++) {
    target[next++] = source[k]! + base;
  }
  return next;
}

/** The pieces as one geometry with one group per material, or null when there are none. */
export function mergeTerrainGeometries(parts: readonly ITerrainGeometry[]): ITerrainGeometry | null {
  if (parts.length === 0) {
    return null;
  }
  let vertices = 0;
  let indexCount = 0;
  for (const part of parts) {
    vertices += part.positions.length / 3;
    indexCount += part.indices.length;
  }
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const uvs = new Float32Array(vertices * 2);
  const runs = new Map<TerrainMaterialKey, IIndexRun[]>();
  let base = 0;
  for (const part of parts) {
    positions.set(part.positions, base * 3);
    normals.set(part.normals, base * 3);
    uvs.set(part.uvs, base * 2);
    for (const { material, start, count } of part.groups) {
      let list = runs.get(material);
      if (!list) {
        list = [];
        runs.set(material, list);
      }
      list.push({ indices: part.indices, start, count, base });
    }
    base += part.positions.length / 3;
  }
  const indices = new Uint32Array(indexCount);
  const groups: ITerrainGeometryGroup[] = [];
  let next = 0;
  for (const [material, list] of runs) {
    const start: number = next;
    for (const run of list) {
      next = copyOffsetIndices(indices, next, run);
    }
    groups.push({ material, start, count: next - start });
  }
  return { positions, normals, uvs, indices, groups };
}

export interface IMergedWaterGeometry {
  positions: Float32Array;
  /** Water depth at each vertex (the open-water shader's shoreline fade). */
  depths: Float32Array;
  /** World-space texture coordinates (the ice). */
  uvs: Float32Array;
  indices: Uint32Array;
}

function mergeWaterSheets(sheets: readonly IWaterGeometry[]): IMergedWaterGeometry | null {
  if (sheets.length === 0) {
    return null;
  }
  let vertices = 0;
  let indexCount = 0;
  for (const sheet of sheets) {
    vertices += sheet.depths.length;
    indexCount += sheet.indices.length;
  }
  const merged: IMergedWaterGeometry = {
    positions: new Float32Array(vertices * 3),
    depths: new Float32Array(vertices),
    uvs: new Float32Array(vertices * 2),
    indices: new Uint32Array(indexCount),
  };
  let base = 0;
  let next = 0;
  for (const sheet of sheets) {
    merged.positions.set(sheet.positions, base * 3);
    merged.depths.set(sheet.depths, base);
    merged.uvs.set(sheet.uvs, base * 2);
    for (const index of sheet.indices) {
      merged.indices[next++] = index + base;
    }
    base += sheet.depths.length;
  }
  return merged;
}

/** The region's water: its open water and its ice, each one geometry (null where there is none). */
export function mergeWaterGeometries(waters: readonly IWaterGeometry[]): {
  open: IMergedWaterGeometry | null;
  ice: IMergedWaterGeometry | null;
} {
  const wet = waters.filter((water) => water.indices.length > 0);
  return {
    open: mergeWaterSheets(wet.filter((water) => !water.frozen)),
    ice: mergeWaterSheets(wet.filter((water) => water.frozen)),
  };
}
