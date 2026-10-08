import { describe, expect, test } from "bun:test";
import ChunkCoordinates from "@/ChunkCoordinates";
import { isSurfaceTerrainDefinition, type CliffTerrainDefinition, type TerrainDefinition } from "@/Terrain";
import { TerrainHeightIndex } from "@/Terrain/TerrainGeometry";
import { resolveTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { IGenerateChunkTerrainContext } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import MockServerConfig from "@/tests/MockServerConfig";
import { BLOCK_SIZE, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { rigStyleIds } from "@/player/rig/RigStyleId";
import {
  DUNGEON_FLOOR_Y,
  DUNGEON_GATE_HEIGHT,
  DUNGEON_GATE_RIFT_HEIGHT,
  DUNGEON_GATE_RIFT_WIDTH,
  DUNGEON_GATE_WIDTH,
  dungeonGateApproaches,
  dungeonGateArrivalColumns,
  dungeonGateArrivalPosition,
  dungeonGateRiftMiddle,
  dungeonGateBlocks,
  dungeonGateFootprint,
  dungeonGateLayout,
  doesChunkOverlapDungeon,
  dungeonTileGround,
  dungeonWallColumnAt,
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

  for (const chunk_size of [10, 16]) {
    test(`the castle at chunk size ${chunk_size}: its moat sunk and walled in stone, its walls and furniture as laid out`, () => {
      const definition = getDungeonTypeDefinition("demon_castle");
      const layout = resolveDungeonLayout("demon_castle", hashStringToSeed(WORLD_ID));
      const chunks = Math.ceil(Math.max(layout.width, layout.depth) / chunk_size);
      const heights = new TerrainHeightIndex(chunk_size);
      const faces: CliffTerrainDefinition[] = [];
      // Each wall tile's blocks, from the floor up: "up:type"
      const columns = new Map<string, string[]>();
      const others: WorldBlockDefinition[] = [];
      for (let chunk_x = -1; chunk_x <= chunks; chunk_x++) {
        for (let chunk_y = -1; chunk_y <= chunks; chunk_y++) {
          const { terrains, blocks } = generate("demon_castle", chunk_size, chunk_x, chunk_y);
          const surfaces = terrains.filter(isSurfaceTerrainDefinition);
          // The chunk's cells, every one covered exactly once
          expect(surfaces.reduce((area, surface) => area + surface.width * surface.length, 0)).toBe(
            chunk_size * chunk_size,
          );
          for (const terrain of terrains) {
            heights.add(terrain);
            if (terrain.geometry_type === "cliff") faces.push(terrain);
          }
          for (const block of blocks) {
            const [x, y, z] = block.position;
            const [col, row] = worldCellToDungeonTile(x, z);
            if (isDungeonWallTile(layout, col, row) && y >= DUNGEON_FLOOR_Y) {
              columns.set(`${x},${z}`, [
                ...(columns.get(`${x},${z}`) ?? []),
                `${y - DUNGEON_FLOOR_Y}:${block.block_type}`,
              ]);
            } else {
              others.push(block);
            }
          }
        }
      }
      // The ground under every cell of the map is the layout's
      let drops = 0;
      for (let row = 0; row < layout.depth; row++) {
        for (let col = 0; col < layout.width; col++) {
          const level = dungeonTileGround(layout, definition.floor_terrain_type, col, row).level;
          expect(heights.sample(col + 0.5, row + 0.5)).toBe(DUNGEON_FLOOR_Y + level);
          for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const there = dungeonTileGround(layout, definition.floor_terrain_type, col + dc, row + dr).level;
            if (level > there) drops += level - there;
          }
          if (isDungeonWallTile(layout, col, row)) {
            const plain = { block_type: definition.wall_block_type, height: definition.wall_height };
            // What the column is built of: its height of its block, but for
            // a passage through it, and its crown on top
            const column = dungeonWallColumnAt(layout, plain, col, row);
            const expected: string[] = [];
            for (let up = 0; up < column.height; up++) {
              if (!column.passage || up < column.passage[0] || up >= column.passage[1]) {
                expected.push(`${up}:${column.block_type}`);
              }
            }
            if (column.crown) expected.push(`${column.height}:${column.crown}`);
            expect((columns.get(`${col},${row}`) ?? []).sort()).toEqual(expected.sort());
          }
        }
      }
      // Every drop into the moat is walled by a cliff face (the rock's border faces aside)
      const moatWalls = faces.filter((face) => face.origin[1] < DUNGEON_FLOOR_Y);
      expect(moatWalls.reduce((sum, face) => sum + (face.width + face.length) * (face.top_start - face.origin[1]), 0)).toBe(drops);
      // The drawbridge's planks lie flush with the banks, over the water
      const planks = others.filter((block) => block.block_type === "DRAWBRIDGE");
      expect(planks.length).toBeGreaterThan(0);
      expect(planks.every((block) => block.position[1] === DUNGEON_FLOOR_Y - 1)).toBe(true);
      expect(others.filter((block) => block.block_type === "DEMON_THRONE")).toHaveLength(1);
    });
  }
});

describe("the rift arch", () => {
  test("is four wide and five tall around a rift two wide and four tall, all of it unbreakable", () => {
    const plan = { anchor: [5, 2, 7] as [number, number, number], axis: "x" as const };
    const layout = dungeonGateLayout(plan);
    expect(layout).toHaveLength(DUNGEON_GATE_WIDTH * DUNGEON_GATE_HEIGHT);
    expect(layout).toHaveLength(20);
    const rift = layout.filter((cell) => cell.block_type === "DUNGEON_PORTAL").map((cell) => cell.cell);
    expect(rift).toHaveLength(DUNGEON_GATE_RIFT_WIDTH * DUNGEON_GATE_RIFT_HEIGHT);
    for (const up of [0, 1, 2, 3]) {
      expect(rift).toContainEqual([5, 2 + up, 7]);
      expect(rift).toContainEqual([6, 2 + up, 7]);
    }
    // The rim: a pillar either side, a lintel over the top
    const rim = layout.filter((cell) => cell.block_type === "DUNGEON_GATE").map((cell) => cell.cell);
    expect(rim).toContainEqual([4, 2, 7]);
    expect(rim).toContainEqual([7, 5, 7]);
    expect(rim).toContainEqual([5, 6, 7]);
    for (const block of dungeonGateBlocks(plan, "lorahworld")) {
      expect(getBlockTypeDefinition(block.block_type).unbreakable).toBe(true);
      expect(block.portal_destination).toBe(
        block.block_type === "DUNGEON_PORTAL" ? "lorahworld" : undefined,
      );
    }
    expect(dungeonGateFootprint(plan)).toEqual([[4, 7], [5, 7], [6, 7], [7, 7]]);
  });

  test("is walked through along the axis it does not span, and sets returners down clear of it", () => {
    for (const axis of ["x", "z"] as const) {
      const plan = { anchor: [0, 0, 0] as [number, number, number], axis };
      const footprint = dungeonGateFootprint(plan).map(([x, z]) => `${x},${z}`);
      const approaches = dungeonGateApproaches(plan);
      const arrival = dungeonGateArrivalColumns(plan);
      expect(approaches).toHaveLength(2 * DUNGEON_GATE_RIFT_WIDTH);
      expect(arrival).toHaveLength(DUNGEON_GATE_RIFT_WIDTH);
      for (const [x, z] of [...approaches, ...arrival]) {
        expect(footprint.includes(`${x},${z}`)).toBe(false);
      }
      // Two blocks out, square in front of the rift's middle
      const [ax, , az] = dungeonGateArrivalPosition(plan);
      const [mx, mz] = dungeonGateRiftMiddle(plan);
      expect(axis === "x" ? [ax, az - mz] : [az, ax - mx]).toEqual([1, 2]);
      expect(axis === "x" ? mx : mz).toBe(1);
      for (const [x, z] of arrival) {
        expect(Math.abs(x + 0.5 - ax)).toBeLessThan(1);
        expect(Math.abs(z + 0.5 - az)).toBeLessThan(1);
      }
    }
  });

  test("lets the tallest character of every rig style walk through standing", () => {
    for (const rigStyle of rigStyleIds) {
      const body = getPlayerCollisionBody({ rigStyle, height: CHARACTER_HEIGHT_SCALE.max });
      expect(body.height).toBeLessThan(DUNGEON_GATE_RIFT_HEIGHT * BLOCK_SIZE);
      // ...and through the rift's width with room either side
      expect(body.radius * 2).toBeLessThan(DUNGEON_GATE_RIFT_WIDTH * BLOCK_SIZE);
    }
  });
});
