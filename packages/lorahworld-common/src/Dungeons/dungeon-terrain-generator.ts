// dungeon-terrain-generator.ts
//
// Builds a dungeon world from its layout. Every chunk the map touches is a
// flat floor (of the dungeon's `floor_terrain_type`) at DUNGEON_FLOOR_Y;
// on it, every wall tile — and every cell of those chunks that lies off
// the map — is a column of the dungeon's unbreakable `wall_block_type`
// `wall_height` tall, and every brazier tile a CAMPFIRE. Every chunk
// beyond is solid rock: a flat stone surface level with the wall tops, its
// cliff faces sealing the border with the floor (emitted by the higher,
// rock side, as every generator does). So the dungeon is a fixed-size pit
// of halls carved out of endless rock, whatever the chunk size.
//
// A layout with features (the castle — see `dungeon-layout-features.ts`)
// reshapes that: its ground patches sink or change the floor (a chunk's
// cells are then merged into flat rectangles, with cliff faces where the
// floor drops — see `dungeon-ground-terrains.ts`), its wall columns build
// wall tiles of other blocks and heights (crowned, or pierced by a
// passage), and its feature blocks are laid in their cells.

import type { ChunkCoordinates } from "@/ChunkCoordinates";
import {
  TERRAIN_DIRECTIONS,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
} from "@/Terrain";
import type { IChunkTerrainGenerator, IGenerateChunkTerrainContext } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  neighbourChunkCoords,
} from "@/Terrain/ChunkTerrainGenerator/chunk-border-helpers";
import { createWorldBlock, type WorldBlockDefinition } from "@/Blocks/Block";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import type { IDungeonTypeDefinition } from "./DungeonType";
import {
  dungeonTileGround,
  dungeonWallColumnAt,
  hasDungeonGroundPatches,
  type IDungeonWallColumn,
} from "./dungeon-layout-features";
import { dungeonGroundTerrains } from "./dungeon-ground-terrains";
import {
  DUNGEON_FLOOR_Y,
  dungeonTileFloorCell,
  dungeonWorldBounds,
  isDungeonWallTile,
  worldCellToDungeonTile,
  type IDungeonLayout,
} from "./DungeonLayout";
import { resolveDungeonLayout } from "./resolve-dungeon-layout";

/** Whether a chunk's footprint overlaps the dungeon map. */
export function doesChunkOverlapDungeon(
  layout: Pick<IDungeonLayout, "width" | "depth">,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): boolean {
  const bounds = dungeonWorldBounds(layout);
  const x0: number = chunk_x * chunk_size;
  const z0: number = chunk_y * chunk_size;
  return (
    x0 < bounds.max_x &&
    x0 + chunk_size > bounds.min_x &&
    z0 < bounds.max_z &&
    z0 + chunk_size > bounds.min_z
  );
}

function describeChunkSurface(
  definition: IDungeonTypeDefinition,
  layout: IDungeonLayout,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): SurfaceTerrainDefinition {
  const inDungeon: boolean = doesChunkOverlapDungeon(layout, chunk_x, chunk_y, chunk_size);
  return {
    type: "terrain",
    id: BLANK_EXAMPLE_UUID,
    geometry_type: "flat",
    terrain_type: inDungeon ? definition.floor_terrain_type : "STONE",
    width: chunk_size,
    length: chunk_size,
    origin: [
      chunk_x * chunk_size,
      inDungeon ? DUNGEON_FLOOR_Y : DUNGEON_FLOOR_Y + definition.wall_height,
      chunk_y * chunk_size,
    ],
  };
}

/** The surface height over a world cell: the dungeon's (patched) floor, or the rock. */
function cellSurfaceHeight(
  definition: IDungeonTypeDefinition,
  layout: IDungeonLayout,
  chunk_size: number,
  x: number,
  z: number,
): number {
  if (!doesChunkOverlapDungeon(layout, Math.floor(x / chunk_size), Math.floor(z / chunk_size), chunk_size)) {
    return DUNGEON_FLOOR_Y + definition.wall_height;
  }
  const [col, row] = worldCellToDungeonTile(x, z);
  return DUNGEON_FLOOR_Y + dungeonTileGround(layout, definition.floor_terrain_type, col, row).level;
}

function isCellInChunk(cell: readonly [number, number, number], x0: number, z0: number, chunk_size: number): boolean {
  return cell[0] >= x0 && cell[0] < x0 + chunk_size && cell[2] >= z0 && cell[2] < z0 + chunk_size;
}

function layoutFor(
  definition: IDungeonTypeDefinition,
  context: IGenerateChunkTerrainContext,
): IDungeonLayout {
  return resolveDungeonLayout(definition.dungeon_type_id, context.seed);
}

export function createDungeonTerrainGenerator(
  definition: IDungeonTypeDefinition,
): IChunkTerrainGenerator {
  return {
    id: definition.terrain_generator_id,
    display_name: definition.display_name,
    description: definition.description,
    generateChunkTerrain(chunkCoords: ChunkCoordinates, context) {
      const chunk_size: number = context.config.chunk_size;
      const layout: IDungeonLayout = layoutFor(definition, context);
      const issuedIds = new Set<string>();
      const nextTerrainId = (): string => {
        const id: string = generateUniqueTerrainId(
          (candidate) => issuedIds.has(candidate) || context.isTerrainIdTaken(candidate),
        );
        issuedIds.add(id);
        return id;
      };
      const overlaps: boolean = doesChunkOverlapDungeon(layout, chunkCoords.x, chunkCoords.y, chunk_size);
      if (overlaps && hasDungeonGroundPatches(layout)) {
        return dungeonGroundTerrains({
          layout,
          floor_terrain_type: definition.floor_terrain_type,
          chunk_x: chunkCoords.x,
          chunk_y: chunkCoords.y,
          chunk_size,
          surfaceHeightAt: (x, z) => cellSurfaceHeight(definition, layout, chunk_size, x, z),
        }).map((terrain): TerrainDefinition => ({ ...terrain, id: nextTerrainId() }));
      }
      const surface = describeChunkSurface(definition, layout, chunkCoords.x, chunkCoords.y, chunk_size);
      const terrains: TerrainDefinition[] = [{ ...surface, id: nextTerrainId() }];
      for (const side of TERRAIN_DIRECTIONS) {
        const [nx, ny] = neighbourChunkCoords(chunkCoords.x, chunkCoords.y, side);
        const face = cliffGapFaceForBorder(
          surface,
          describeChunkSurface(definition, layout, nx, ny, chunk_size),
          side,
          chunkBorderSegment(chunkCoords.x, chunkCoords.y, chunk_size, side),
        );
        if (face) {
          terrains.push({ ...face, id: nextTerrainId() });
        }
      }
      return terrains;
    },
    generateChunkBlocks(chunkCoords: ChunkCoordinates, context) {
      const chunk_size: number = context.config.chunk_size;
      const layout: IDungeonLayout = layoutFor(definition, context);
      if (!doesChunkOverlapDungeon(layout, chunkCoords.x, chunkCoords.y, chunk_size)) {
        return [];
      }
      const blocks: WorldBlockDefinition[] = [];
      const x0: number = chunkCoords.x * chunk_size;
      const z0: number = chunkCoords.y * chunk_size;
      const plain: IDungeonWallColumn = {
        block_type: definition.wall_block_type,
        height: definition.wall_height,
      };
      for (let x = x0; x < x0 + chunk_size; x++) {
        for (let z = z0; z < z0 + chunk_size; z++) {
          const [col, row] = worldCellToDungeonTile(x, z);
          if (!isDungeonWallTile(layout, col, row)) {
            continue;
          }
          const column: IDungeonWallColumn = dungeonWallColumnAt(layout, plain, col, row);
          const [open_from, open_to] = column.passage ?? [0, 0];
          for (let up = 0; up < column.height; up++) {
            if (up < open_from || up >= open_to) {
              blocks.push(createWorldBlock(column.block_type, [x, DUNGEON_FLOOR_Y + up, z]));
            }
          }
          if (column.crown) {
            blocks.push(createWorldBlock(column.crown, [x, DUNGEON_FLOOR_Y + column.height, z]));
          }
        }
      }
      for (const tile of layout.braziers) {
        const cell = dungeonTileFloorCell(tile);
        if (isCellInChunk(cell, x0, z0, chunk_size)) {
          blocks.push(createWorldBlock("CAMPFIRE", cell));
        }
      }
      for (const feature of layout.features?.blocks ?? []) {
        const [x, y, z] = dungeonTileFloorCell(feature.tile);
        const cell: [number, number, number] = [x, y + feature.up, z];
        if (isCellInChunk(cell, x0, z0, chunk_size)) {
          blocks.push(
            createWorldBlock(feature.block_type, cell, feature.facing ? { facing: feature.facing } : undefined),
          );
        }
      }
      return blocks;
    },
  };
}
