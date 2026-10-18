import { describe, expect, test } from "bun:test";
import { createWorldCollision } from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import type { IWorldCollision } from "@lorahworld/common/physics";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import {
  blocksOf,
  withBlocksSaved,
  withChunksOutsideRadiusEvicted,
  type TBlockChunks,
} from "@/stores/block-chunks";
import { chunkSquare, createGeneratedWorld } from "@/game/world-session/generated-world";
import ClientWorldCollision from "./client-world-collision";

const world = createGeneratedWorld("client-collision-test");

/** What the stores would hold after these payloads. */
function held(chunks: readonly [number, number][]) {
  const payload = world.payload(chunks);
  const terrain_map: Record<string, TerrainDefinition> = {};
  for (const terrain of payload.terrain) {
    terrain_map[terrain.id] = terrain;
  }
  return { terrain_map, block_chunks: withBlocksSaved(new Map(), payload.blocks ?? []) };
}

/** The two collisions answer every query alike over the given chunks. */
function expectSameCollision(
  actual: IWorldCollision,
  expected: IWorldCollision,
  chunks: readonly [number, number][],
): void {
  let probes = 0;
  for (const [cx, cy] of chunks) {
    for (let i = 0; i < 12; i++) {
      // A fixed scatter of points through the chunk
      const x = cx * DefaultChunkSize + ((i * 7.31) % DefaultChunkSize);
      const z = cy * DefaultChunkSize + ((i * 3.77) % DefaultChunkSize);
      expect(actual.sampleTerrainHeight(x, z)).toBe(expected.sampleTerrainHeight(x, z));
      expect(actual.sampleWaterLevel?.(x, z)).toBe(expected.sampleWaterLevel?.(x, z) ?? null);
      expect(actual.solidBlockCellsInColumn?.(Math.floor(x), Math.floor(z))).toEqual(
        expected.solidBlockCellsInColumn?.(Math.floor(x), Math.floor(z)),
      );
      probes++;
    }
  }
  expect(probes).toBeGreaterThan(0);
}

function rebuilt(terrain_map: Record<string, TerrainDefinition>, block_chunks: TBlockChunks) {
  return createWorldCollision(Object.values(terrain_map), [...blocksOf(block_chunks)], DefaultChunkSize);
}

describe("ClientWorldCollision", () => {
  test("streams chunks in and out and still collides like a full rebuild", () => {
    const collision = new ClientWorldCollision(DefaultChunkSize);
    let { terrain_map, block_chunks } = held(chunkSquare(0, 0, 2));
    collision.sync(terrain_map, block_chunks);
    expectSameCollision(collision.collision, rebuilt(terrain_map, block_chunks), chunkSquare(0, 0, 2));

    // A border crossing east: the next column arrives...
    const column: [number, number][] = chunkSquare(3, 0, 2).filter(([x]) => x === 3);
    const arrived = held(column);
    terrain_map = { ...terrain_map, ...arrived.terrain_map };
    block_chunks = withBlocksSaved(block_chunks, [...blocksOf(arrived.block_chunks)]);
    const sync = collision.sync(terrain_map, block_chunks);
    expect(sync.terrain_added).toBe(Object.keys(arrived.terrain_map).length);
    expect(sync.chunks_indexed).toBe(arrived.block_chunks.size);

    // ...and the far column is evicted
    for (const [id, terrain] of Object.entries(terrain_map)) {
      if (terrain.origin[0] < -1 * DefaultChunkSize) {
        delete terrain_map[id];
      }
    }
    terrain_map = { ...terrain_map };
    block_chunks = withChunksOutsideRadiusEvicted(block_chunks, 1, 0, 2);
    const evicted = collision.sync(terrain_map, block_chunks);
    expect(evicted.terrain_removed).toBeGreaterThan(0);
    expect(evicted.chunks_indexed).toBe(0);

    const now = chunkSquare(1, 0, 2);
    expectSameCollision(collision.collision, rebuilt(terrain_map, block_chunks), now);
    // The evicted column reads as unloaded ground
    expect(collision.collision.solidBlockCellsInColumn?.(-15, 3)).toBeUndefined();
  });

  test("does nothing for the same stores", () => {
    const collision = new ClientWorldCollision(DefaultChunkSize);
    const { terrain_map, block_chunks } = held(chunkSquare(0, 0, 1));
    collision.sync(terrain_map, block_chunks);
    expect(collision.sync(terrain_map, block_chunks)).toEqual({
      terrain_added: 0,
      terrain_removed: 0,
      chunks_indexed: 0,
      chunks_removed: 0,
    });
  });
});
