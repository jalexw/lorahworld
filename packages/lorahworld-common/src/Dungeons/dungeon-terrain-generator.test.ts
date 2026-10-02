import { describe, expect, test } from "bun:test";
import ChunkCoordinates from "@/ChunkCoordinates";
import { isSurfaceTerrainDefinition, type TerrainDefinition } from "@/Terrain";
import { resolveTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { IGenerateChunkTerrainContext } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import MockServerConfig from "@/tests/MockServerConfig";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import {
  DUNGEON_FLOOR_Y,
  dungeonGateApproaches,
  dungeonGateArrivalColumn,
  dungeonGateBlocks,
  dungeonGateFootprint,
  dungeonGateLayout,
  doesChunkOverlapDungeon,
  getDungeonTypeDefinition,
  isDungeonWallTile,
  resolveDungeonLayout,
  worldCellToDungeonTile,
  type DungeonTypeId,
} from "@/Dungeons";

const WORLD_ID = "dungeon-testtesttest";

function generate(
  dungeon_type_id: DungeonTypeId,
  chunk_size: number,
  chunk_x: number,
  chunk_y: number,
): { terrains: TerrainDefinition[]; blocks: WorldBlockDefinition[] } {
  const definition = getDungeonTypeDefinition(dungeon_type_id);
  const generator = resolveTerrainGenerator(definition.terrain_generator_id);
  const context: IGenerateChunkTerrainContext = {
    config: { ...MockServerConfig, chunk_size },
    seed: hashStringToSeed(WORLD_ID),
    isTerrainIdTaken: () => false,
  };
  const chunk = new ChunkCoordinates({ chunk_x, chunk_y, chunk_size });
  return {
    terrains: generator.generateChunkTerrain(chunk, context),
    blocks: generator.generateChunkBlocks?.(chunk, context) ?? [],
  };
}

describe("the dungeon terrain generators", () => {
  for (const dungeon_type_id of ["old_crypt", "catacombs"] as const) {
    for (const chunk_size of [10, 16]) {
      test(`${dungeon_type_id} at chunk size ${chunk_size}: a floor where the map is, rock beyond, walls as tall as the rock`, () => {
        const definition = getDungeonTypeDefinition(dungeon_type_id);
        const layout = resolveDungeonLayout(dungeon_type_id, hashStringToSeed(WORLD_ID));
        const chunks = Math.ceil(Math.max(layout.width, layout.depth) / chunk_size);
        for (let chunk_x = -1; chunk_x <= chunks; chunk_x++) {
          for (let chunk_y = -1; chunk_y <= chunks; chunk_y++) {
            const { terrains, blocks } = generate(dungeon_type_id, chunk_size, chunk_x, chunk_y);
            const surfaces = terrains.filter(isSurfaceTerrainDefinition);
            expect(surfaces).toHaveLength(1);
            const inDungeon = doesChunkOverlapDungeon(layout, chunk_x, chunk_y, chunk_size);
            expect(surfaces[0]!.origin[1]).toBe(
              inDungeon ? DUNGEON_FLOOR_Y : DUNGEON_FLOOR_Y + definition.wall_height,
            );
            if (!inDungeon) {
              expect(blocks).toHaveLength(0);
              // Rock beside the floor seals the border with a cliff face
              const bordersFloor = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) =>
                doesChunkOverlapDungeon(layout, chunk_x + dx!, chunk_y + dy!, chunk_size),
              );
              expect(terrains.length > 1).toBe(bordersFloor);
              continue;
            }
            const x0 = chunk_x * chunk_size;
            const z0 = chunk_y * chunk_size;
            const columns = new Map<string, number>();
            for (const block of blocks) {
              const [x, y, z] = block.position;
              expect(x >= x0 && x < x0 + chunk_size && z >= z0 && z < z0 + chunk_size).toBe(true);
              if (block.block_type === "DUNGEON_WALL") {
                expect(y >= DUNGEON_FLOOR_Y && y < DUNGEON_FLOOR_Y + definition.wall_height).toBe(true);
                columns.set(`${x},${z}`, (columns.get(`${x},${z}`) ?? 0) + 1);
              } else {
                expect(block.block_type).toBe("CAMPFIRE");
                expect(y).toBe(DUNGEON_FLOOR_Y);
              }
            }
            for (let x = x0; x < x0 + chunk_size; x++) {
              for (let z = z0; z < z0 + chunk_size; z++) {
                const [col, row] = worldCellToDungeonTile(x, z);
                const wall = isDungeonWallTile(layout, col, row);
                expect(columns.get(`${x},${z}`) ?? 0).toBe(wall ? definition.wall_height : 0);
              }
            }
          }
        }
      });
    }
  }

  test("is deterministic", () => {
    expect(generate("catacombs", 10, 1, 2).blocks).toEqual(generate("catacombs", 10, 1, 2).blocks);
  });
});

describe("the rift arch", () => {
  test("is three wide and three tall around a rift two tall, all of it unbreakable", () => {
    const plan = { anchor: [5, 2, 7] as [number, number, number], axis: "x" as const };
    const layout = dungeonGateLayout(plan);
    expect(layout).toHaveLength(9);
    expect(layout.filter((cell) => cell.block_type === "DUNGEON_PORTAL").map((cell) => cell.cell)).toEqual([
      [5, 2, 7],
      [5, 3, 7],
    ]);
    const blocks = dungeonGateBlocks(plan, "lorahworld");
    expect(blocks.filter((block) => block.portal_destination === "lorahworld")).toHaveLength(2);
    expect(dungeonGateFootprint(plan)).toEqual([[4, 7], [5, 7], [6, 7]]);
  });

  test("is walked through along the axis it does not span, and sets returners down clear of it", () => {
    for (const axis of ["x", "z"] as const) {
      const plan = { anchor: [0, 0, 0] as [number, number, number], axis };
      const footprint = dungeonGateFootprint(plan).map(([x, z]) => `${x},${z}`);
      for (const [x, z] of [...dungeonGateApproaches(plan), dungeonGateArrivalColumn(plan)]) {
        expect(footprint.includes(`${x},${z}`)).toBe(false);
      }
      const [ax, az] = dungeonGateArrivalColumn(plan);
      expect(Math.abs(ax) + Math.abs(az)).toBe(2);
      expect(axis === "x" ? ax : az).toBe(0);
    }
  });
});
