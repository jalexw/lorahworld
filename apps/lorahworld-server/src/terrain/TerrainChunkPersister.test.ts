import { describe, expect, test } from "bun:test";
import TerrainChunkPersister from "./TerrainChunkPersister";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import type { ILogger } from "@lorahworld/common/ILogger";

function makeChunk(chunk_x: number, chunk_y: number): ChunkCoordinates {
  return new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: 10 });
}

function makeTerrain(): TerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "GRASS",
    id: crypto.randomUUID(),
    width: 10,
    length: 10,
    origin: [0, 0, 0],
  };
}

function makeLogger(errors: string[]): ILogger {
  return {
    log: () => {},
    warn: () => {},
    error: (msg: string) => {
      errors.push(msg);
    },
    verbose: () => {},
  };
}

describe("TerrainChunkPersister", () => {
  test("persists enqueued chunks in order", async () => {
    const saved: string[] = [];
    const persister = new TerrainChunkPersister(async (chunk) => {
      saved.push(chunk.chunk_id);
    }, makeLogger([]));

    persister.enqueue(makeChunk(0, 0), [makeTerrain()]);
    persister.enqueue(makeChunk(1, 0), [makeTerrain()]);
    persister.enqueue(makeChunk(0, 1), [makeTerrain()]);
    expect(persister.pendingWrites).toBeGreaterThan(0);

    await persister.flush();

    expect(saved).toEqual(["(0,0)", "(1,0)", "(0,1)"]);
    expect(persister.pendingWrites).toBe(0);
  });

  test("a failing write is logged and does not block later writes", async () => {
    const saved: string[] = [];
    const errors: string[] = [];
    const persister = new TerrainChunkPersister(async (chunk) => {
      if (chunk.chunk_id === "(1,0)") {
        throw new Error("database unavailable");
      }
      saved.push(chunk.chunk_id);
    }, makeLogger(errors));

    persister.enqueue(makeChunk(0, 0), [makeTerrain()]);
    persister.enqueue(makeChunk(1, 0), [makeTerrain()]);
    persister.enqueue(makeChunk(2, 0), [makeTerrain()]);

    await persister.flush();

    expect(saved).toEqual(["(0,0)", "(2,0)"]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("(1,0)");
    expect(errors[0]).toContain("database unavailable");
    expect(persister.pendingWrites).toBe(0);
  });
});
