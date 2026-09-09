// chunk-border-helpers.ts
//
// Shared geometry for chunk-based terrain generators: the border segments of
// a chunk footprint, neighbour coordinates per side, and the cliff face
// needed to seal the vertical gap between two adjacent chunk surfaces.
// Because both sides of a border evaluate the same deterministic height
// field, each face is emitted exactly once (by the higher chunk).

import {
  type CliffTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainDirection,
} from "@/Terrain/Terrain";
import { terrainSurfaceHeightAt } from "@/Terrain/TerrainGeometry";

export interface IChunkBorderSegment {
  /** Border corner with the smaller coordinate along the segment axis */
  start: readonly [x: number, z: number];
  /** Border corner with the larger coordinate along the segment axis */
  end: readonly [x: number, z: number];
}

export function chunkBorderSegment(
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  side: TerrainDirection,
): IChunkBorderSegment {
  const x0 = chunk_x * chunk_size;
  const z0 = chunk_y * chunk_size;
  const x1 = x0 + chunk_size;
  const z1 = z0 + chunk_size;
  switch (side) {
    case "north":
      return { start: [x0, z0], end: [x1, z0] };
    case "south":
      return { start: [x0, z1], end: [x1, z1] };
    case "west":
      return { start: [x0, z0], end: [x0, z1] };
    case "east":
      return { start: [x1, z0], end: [x1, z1] };
  }
}

export function neighbourChunkCoords(
  chunk_x: number,
  chunk_y: number,
  side: TerrainDirection,
): [chunk_x: number, chunk_y: number] {
  switch (side) {
    case "north":
      return [chunk_x, chunk_y - 1];
    case "south":
      return [chunk_x, chunk_y + 1];
    case "east":
      return [chunk_x + 1, chunk_y];
    case "west":
      return [chunk_x - 1, chunk_y];
  }
}

const GAP_EPSILON = 1e-6;

/**
 * The vertical face needed along one chunk border to seal the gap between
 * this chunk's surface and the neighbouring surface, or null when this
 * chunk's edge is not above the neighbour's anywhere along the border (in
 * which case the neighbour emits the face for its own higher portion).
 *
 * Surface edges are linear along a border, so the gap is a trapezoid (or a
 * triangle when the two edges cross part-way).
 */
export function cliffGapFaceForBorder(
  own: SurfaceTerrainDefinition,
  neighbour: SurfaceTerrainDefinition,
  side: TerrainDirection,
  segment: IChunkBorderSegment,
): Omit<CliffTerrainDefinition, "id"> | null {
  const heightOn = (
    surface: SurfaceTerrainDefinition,
    point: readonly [number, number],
  ): number => {
    const height = terrainSurfaceHeightAt(surface, point[0], point[1]);
    if (height === null) {
      throw new Error(
        "Expected chunk surfaces to cover their shared border segment!",
      );
    }
    return height;
  };

  const ownStart = heightOn(own, segment.start);
  const ownEnd = heightOn(own, segment.end);
  const neighbourStart = heightOn(neighbour, segment.start);
  const neighbourEnd = heightOn(neighbour, segment.end);

  const diffStart = ownStart - neighbourStart;
  const diffEnd = ownEnd - neighbourEnd;
  if (diffStart <= GAP_EPSILON && diffEnd <= GAP_EPSILON) {
    return null;
  }

  // Restrict to the sub-interval of the border where this chunk is the
  // higher side. The difference is linear, so there is at most one crossing.
  let t0 = 0;
  let t1 = 1;
  if (diffStart < 0) {
    t0 = diffStart / (diffStart - diffEnd);
  } else if (diffEnd < 0) {
    t1 = diffStart / (diffStart - diffEnd);
  }
  if (t1 - t0 <= GAP_EPSILON) {
    return null;
  }

  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
  const startX = lerp(segment.start[0], segment.end[0], t0);
  const startZ = lerp(segment.start[1], segment.end[1], t0);
  const endX = lerp(segment.start[0], segment.end[0], t1);
  const endZ = lerp(segment.start[1], segment.end[1], t1);

  const baseStart = lerp(neighbourStart, neighbourEnd, t0);
  const baseEnd = lerp(neighbourStart, neighbourEnd, t1);
  const topStart = Math.max(lerp(ownStart, ownEnd, t0), baseStart);
  const topEnd = Math.max(lerp(ownStart, ownEnd, t1), baseEnd);
  if (topStart - baseStart <= GAP_EPSILON && topEnd - baseEnd <= GAP_EPSILON) {
    return null;
  }

  return {
    type: "terrain",
    geometry_type: "cliff",
    terrain_type: "STONE",
    origin: [startX, baseStart, startZ],
    width: endX - startX,
    length: endZ - startZ,
    facing: side,
    base_end: baseEnd,
    top_start: topStart,
    top_end: topEnd,
  };
}

/**
 * Split a sealed border face into geological layers: a topsoil band (at most
 * one height level deep, directly beneath the higher surface) and the stone
 * beneath it. This is what puts "stone beneath the dirt" on display wherever
 * the terrain drops: a grass chunk's cliff shows a dirt lip over rock, a
 * sand chunk's shows sand over rock.
 *
 * Returns 1 face when the gap never exceeds the band depth, otherwise 2
 * (topsoil band + stone remainder). Faces keep the trapezoid invariants:
 * the band boundary is linear along the segment because base and top are.
 */
export function layeredCliffFacesForGap(
  face: Omit<CliffTerrainDefinition, "id">,
  topsoil_terrain_type: Omit<CliffTerrainDefinition, "id">["terrain_type"],
  band_depth: number,
): Omit<CliffTerrainDefinition, "id">[] {
  const base_start = face.origin[1];
  const base_end = face.base_end;
  const band_bottom_start = Math.max(base_start, face.top_start - band_depth);
  const band_bottom_end = Math.max(base_end, face.top_end - band_depth);

  const topsoil: Omit<CliffTerrainDefinition, "id"> = {
    ...face,
    terrain_type: topsoil_terrain_type,
    origin: [face.origin[0], band_bottom_start, face.origin[2]],
    base_end: band_bottom_end,
  };

  const stone_gap_start = band_bottom_start - base_start;
  const stone_gap_end = band_bottom_end - base_end;
  if (stone_gap_start <= GAP_EPSILON && stone_gap_end <= GAP_EPSILON) {
    return [topsoil];
  }

  const stone: Omit<CliffTerrainDefinition, "id"> = {
    ...face,
    terrain_type: "STONE",
    top_start: band_bottom_start,
    top_end: band_bottom_end,
  };
  return [topsoil, stone];
}
