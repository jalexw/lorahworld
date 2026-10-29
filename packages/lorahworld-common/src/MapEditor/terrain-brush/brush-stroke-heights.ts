// brush-stroke-heights.ts
//
// What one stroke of the terrain brush does to the lattice vertices under
// it, given how high the ground stands at each of them now. Pure: heights
// in, the vertices that moved (rounded to what a tile stores) out.

import { MAX_BLOCK_Y, MIN_BLOCK_Y } from "@/Blocks/Block";
import { roundHeightfieldHeight } from "@/Terrain/heightfield/heightfield-grid";
import {
  TERRAIN_BRUSH_SMOOTHING,
  TERRAIN_BRUSH_STEP,
  type ITerrainBrushStroke,
} from "./TerrainBrush";

/** A lattice vertex's key, "x,z". */
export type TVertexKey = `${number},${number}`;

export function vertexKey(x: number, z: number): TVertexKey {
  return `${x},${z}`;
}

/** The ground height at a lattice vertex, or null where no smooth ground holds it. */
export type TVertexHeightLookup = (x: number, z: number) => number | null;

/** How much of a stroke reaches a vertex this far from the brush's middle: 1 there, easing to 0 at the rim. */
export function terrainBrushFalloff(distance: number, radius: number): number {
  if (distance >= radius) {
    return 0;
  }
  return 0.5 * (1 + Math.cos((Math.PI * distance) / radius));
}

/** Flattening's reach: the whole inner half of the brush levelled, easing out over the outer half. */
function flattenWeight(distance: number, radius: number): number {
  const inner: number = radius / 2;
  return distance <= inner ? 1 : terrainBrushFalloff(distance - inner, radius - inner);
}

/** The ground's lowest and highest a stroke may move a vertex to. */
const MIN_HEIGHT: number = MIN_BLOCK_Y + 1;
const MAX_HEIGHT: number = MAX_BLOCK_Y - 2;

function neighbourhoodMean(heightAt: TVertexHeightLookup, x: number, z: number): number | null {
  let sum = 0;
  let count = 0;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const height: number | null = heightAt(x + dx, z + dz);
      if (height !== null) {
        sum += height;
        count++;
      }
    }
  }
  return count > 0 ? sum / count : null;
}

/**
 * The new height of every vertex the stroke moves (keyed "x,z"), read
 * against the heights before it: vertices under the brush that smooth
 * ground holds, whose rounded height changed. Null when flattening finds
 * no ground at the brush's middle to level to.
 */
export function brushStrokeHeights(
  stroke: ITerrainBrushStroke,
  heightAt: TVertexHeightLookup,
  groundAtCenter: number | null,
): Map<TVertexKey, number> | null {
  const [cx, cz] = stroke.center;
  const radius: number = stroke.radius;
  const level: number | null = stroke.level ?? groundAtCenter;
  if (stroke.tool === "flatten" && level === null) {
    return null;
  }
  const moved = new Map<TVertexKey, number>();
  for (let z = Math.ceil(cz - radius); z <= Math.floor(cz + radius); z++) {
    for (let x = Math.ceil(cx - radius); x <= Math.floor(cx + radius); x++) {
      const before: number | null = heightAt(x, z);
      const distance: number = Math.hypot(x - cx, z - cz);
      if (before === null || distance >= radius) {
        continue;
      }
      let after: number = before;
      switch (stroke.tool) {
        case "raise":
          after = before + TERRAIN_BRUSH_STEP * terrainBrushFalloff(distance, radius);
          break;
        case "lower":
          after = before - TERRAIN_BRUSH_STEP * terrainBrushFalloff(distance, radius);
          break;
        case "flatten":
          after = before + (level! - before) * flattenWeight(distance, radius);
          break;
        case "smooth": {
          const mean: number | null = neighbourhoodMean(heightAt, x, z);
          after =
            mean === null
              ? before
              : before + (mean - before) * TERRAIN_BRUSH_SMOOTHING * terrainBrushFalloff(distance, radius);
          break;
        }
      }
      const rounded: number = roundHeightfieldHeight(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, after)));
      if (rounded !== before) {
        moved.set(vertexKey(x, z), rounded);
      }
    }
  }
  return moved;
}
