// dungeon-ground-terrains.ts
//
// The terrain of a dungeon chunk whose floor is reshaped by ground patches
// (a moat sunk below its banks, a gravel courtyard): its cells merged into
// as few flat rectangles as their level and ground allow, and a cliff face
// on every edge where a cell stands above its neighbour — emitted by the
// higher side, as the chunk generators' border faces are, so each face is
// built once whichever chunk it lies on the border of. A neighbour outside
// the dungeon's chunks is the rock, which is higher than any floor and
// seals that border itself.

import type {
  CliffTerrainDefinition,
  FlatTerrainDefinition,
  TerrainDirection,
  TerrainType,
} from "@/Terrain";
import { DUNGEON_FLOOR_Y, worldCellToDungeonTile, type IDungeonLayout } from "./DungeonLayout";
import { dungeonTileGround, type IDungeonTileGround } from "./dungeon-layout-features";

export interface IDungeonGroundTerrainOpts {
  layout: IDungeonLayout;
  floor_terrain_type: TerrainType;
  chunk_x: number;
  chunk_y: number;
  chunk_size: number;
  /** The surface height of the world cell (x, z) — the rock's beyond the dungeon's chunks. */
  surfaceHeightAt: (x: number, z: number) => number;
}

type TFace = Omit<CliffTerrainDefinition, "id">;
type TFlat = Omit<FlatTerrainDefinition, "id">;

/** The flat rectangles covering a chunk's cells, merged by level and ground. */
export function dungeonGroundSurfaces(opts: IDungeonGroundTerrainOpts): TFlat[] {
  const { layout, floor_terrain_type, chunk_size } = opts;
  const x0: number = opts.chunk_x * chunk_size;
  const z0: number = opts.chunk_y * chunk_size;
  const keys: string[] = [];
  const grounds: IDungeonTileGround[] = [];
  for (let dz = 0; dz < chunk_size; dz++) {
    for (let dx = 0; dx < chunk_size; dx++) {
      const [col, row] = worldCellToDungeonTile(x0 + dx, z0 + dz);
      const ground = dungeonTileGround(layout, floor_terrain_type, col, row);
      grounds.push(ground);
      keys.push(`${ground.level}:${ground.terrain_type}`);
    }
  }
  const taken = new Uint8Array(chunk_size * chunk_size);
  const surfaces: TFlat[] = [];
  for (let dz = 0; dz < chunk_size; dz++) {
    for (let dx = 0; dx < chunk_size; dx++) {
      const start: number = dz * chunk_size + dx;
      if (taken[start]) {
        continue;
      }
      const key: string = keys[start]!;
      let width = 1;
      while (dx + width < chunk_size && !taken[start + width] && keys[start + width] === key) {
        width += 1;
      }
      let depth = 1;
      const rowMatches = (rowStart: number): boolean => {
        for (let i = 0; i < width; i++) {
          if (taken[rowStart + i] || keys[rowStart + i] !== key) {
            return false;
          }
        }
        return true;
      };
      while (dz + depth < chunk_size && rowMatches(start + depth * chunk_size)) {
        depth += 1;
      }
      for (let r = 0; r < depth; r++) {
        taken.fill(1, start + r * chunk_size, start + r * chunk_size + width);
      }
      const ground = grounds[start]!;
      surfaces.push({
        type: "terrain",
        geometry_type: "flat",
        terrain_type: ground.terrain_type,
        width,
        length: depth,
        origin: [x0 + dx, DUNGEON_FLOOR_Y + ground.level, z0 + dz],
      });
    }
  }
  return surfaces;
}

/** One cell edge where the cell stands above its neighbour. */
interface IDrop {
  /** The world coordinate of the boundary the edge lies on (z for a north/south edge, x for west/east). */
  line: number;
  /** Where along that boundary the edge starts (x, or z). */
  along: number;
  top: number;
  base: number;
}

const SIDES: readonly { side: TerrainDirection; dx: number; dz: number }[] = [
  { side: "north", dx: 0, dz: -1 },
  { side: "south", dx: 0, dz: 1 },
  { side: "west", dx: -1, dz: 0 },
  { side: "east", dx: 1, dz: 0 },
];

/** The cliff faces where a chunk's cells drop to their neighbours, runs merged. */
export function dungeonGroundFaces(opts: IDungeonGroundTerrainOpts): TFace[] {
  const { chunk_size, surfaceHeightAt } = opts;
  const x0: number = opts.chunk_x * chunk_size;
  const z0: number = opts.chunk_y * chunk_size;
  const faces: TFace[] = [];
  for (const { side, dx, dz } of SIDES) {
    const alongX: boolean = dz !== 0;
    const drops: IDrop[] = [];
    for (let i = 0; i < chunk_size; i++) {
      for (let j = 0; j < chunk_size; j++) {
        const x: number = x0 + (alongX ? j : i);
        const z: number = z0 + (alongX ? i : j);
        const top: number = surfaceHeightAt(x, z);
        const base: number = surfaceHeightAt(x + dx, z + dz);
        if (top <= base) {
          continue;
        }
        // The edge's line: the cell's north/south (z) or west/east (x) boundary
        const line: number = alongX ? z + Math.max(0, dz) : x + Math.max(0, dx);
        drops.push({ line, along: alongX ? x : z, top, base });
      }
    }
    drops.sort((a, b) => a.line - b.line || a.along - b.along);
    for (let k = 0; k < drops.length; ) {
      const first: IDrop = drops[k]!;
      let end: number = first.along + 1;
      k += 1;
      while (
        k < drops.length &&
        drops[k]!.line === first.line &&
        drops[k]!.along === end &&
        drops[k]!.top === first.top &&
        drops[k]!.base === first.base
      ) {
        end += 1;
        k += 1;
      }
      faces.push({
        type: "terrain",
        geometry_type: "cliff",
        terrain_type: "STONE",
        origin: alongX ? [first.along, first.base, first.line] : [first.line, first.base, first.along],
        width: alongX ? end - first.along : 0,
        length: alongX ? 0 : end - first.along,
        facing: side,
        base_end: first.base,
        top_start: first.top,
        top_end: first.top,
      });
    }
  }
  return faces;
}

/** Both, ready for their ids. */
export function dungeonGroundTerrains(opts: IDungeonGroundTerrainOpts): (TFlat | TFace)[] {
  return [...dungeonGroundSurfaces(opts), ...dungeonGroundFaces(opts)];
}
