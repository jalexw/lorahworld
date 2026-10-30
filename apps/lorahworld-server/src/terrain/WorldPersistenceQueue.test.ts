import { describe, expect, test } from "bun:test";
import WorldPersistenceQueue from "./WorldPersistenceQueue";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import { createWorldBlock } from "@lorahworld/common/Blocks";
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

function makeLogger(errors: string[], warnings: string[] = []): ILogger {
  return {
    log: () => {},
    warn: (msg: string) => {
      warnings.push(msg);
    },
    error: (msg: string) => {
      errors.push(msg);
    },
    verbose: () => {},
  };
}

interface IRecordingQueue {
  queue: WorldPersistenceQueue;
  writes: string[];
}

function makeRecordingQueue(opts?: {
  failWrites?: (label: string) => boolean;
  errors?: string[];
  warnings?: string[];
  retryDelaysMs?: readonly number[];
}): IRecordingQueue {
  const writes: string[] = [];
  const queue = new WorldPersistenceQueue({
    saveChunk: async (chunk) => {
      const label = `chunk:${chunk.chunk_id}`;
      if (opts?.failWrites?.(label)) {
        throw new Error("database unavailable");
      }
      writes.push(label);
    },
    persistPlayerState: async (snapshot) => {
      const label = `playerState:${snapshot.character_id}`;
      if (opts?.failWrites?.(label)) {
        throw new Error("database unavailable");
      }
      writes.push(label);
    },
    persistBlockEdit: async (edit) => {
      const where =
        edit.kind === "blockBroken"
          ? edit.position
          : edit.kind === "mapEdited"
            ? [edit.placed.length, edit.broken.length]
            : edit.block.position;
      const label = `${edit.kind}:(${where.join(",")})`;
      if (opts?.failWrites?.(label)) {
        throw new Error("database unavailable");
      }
      writes.push(label);
    },
    logger: makeLogger(opts?.errors ?? [], opts?.warnings ?? []),
    retryDelaysMs: opts?.retryDelaysMs ?? [],
  });
  return { queue, writes };
}

describe("WorldPersistenceQueue", () => {
  test("persists enqueued chunks in order", async () => {
    const { queue, writes } = makeRecordingQueue();
    queue.enqueueChunk(makeChunk(0, 0), [makeTerrain()]);
    queue.enqueueChunk(makeChunk(1, 0), [makeTerrain()]);
    queue.enqueueChunk(makeChunk(0, 1), [makeTerrain()]);
    expect(queue.pendingWrites).toBeGreaterThan(0);

    await queue.flush();

    expect(writes).toEqual(["chunk:(0,0)", "chunk:(1,0)", "chunk:(0,1)"]);
    expect(queue.pendingWrites).toBe(0);
  });

  test("keeps block edits ordered after the chunk saves enqueued before them", async () => {
    // The race this queue exists to prevent: a chunk's generated blocks are
    // enqueued, then a player breaks one of those blocks. The break's DELETE
    // must run after the chunk's INSERT, or the block resurrects on the next
    // world boot.
    const { queue, writes } = makeRecordingQueue();
    queue.enqueueChunk(makeChunk(0, 0), [makeTerrain()], [
      createWorldBlock("WOOD_LOG", [3, 1, 4]),
    ]);
    queue.enqueueBlockEdits([
      { kind: "blockBroken", position: [3, 1, 4], by_uid: crypto.randomUUID() },
    ]);
    queue.enqueueChunk(makeChunk(1, 0), [makeTerrain()]);

    await queue.flush();

    expect(writes).toEqual([
      "chunk:(0,0)",
      "blockBroken:(3,1,4)",
      "chunk:(1,0)",
    ]);
  });

  test("retries a failing write before dropping it, without reordering", async () => {
    let remainingFailures = 2;
    const errors: string[] = [];
    const warnings: string[] = [];
    const { queue, writes } = makeRecordingQueue({
      failWrites: (label) => {
        if (label === "blockPlaced:(1,2,3)" && remainingFailures > 0) {
          remainingFailures--;
          return true;
        }
        return false;
      },
      errors,
      warnings,
      retryDelaysMs: [0, 0, 0],
    });

    queue.enqueueBlockEdits([
      {
        kind: "blockPlaced",
        block: createWorldBlock("DIRT", [1, 2, 3]),
        by_uid: crypto.randomUUID(),
      },
      { kind: "blockBroken", position: [4, 5, 6], by_uid: crypto.randomUUID() },
    ]);

    await queue.flush();

    // The retried write succeeded on its third attempt and still landed
    // before the edit enqueued after it.
    expect(writes).toEqual(["blockPlaced:(1,2,3)", "blockBroken:(4,5,6)"]);
    expect(errors).toHaveLength(0);
    expect(warnings).toHaveLength(2);
  });

  test("a write that keeps failing is dropped with an error and later writes proceed", async () => {
    const errors: string[] = [];
    const { queue, writes } = makeRecordingQueue({
      failWrites: (label) => label === "chunk:(1,0)",
      errors,
      retryDelaysMs: [0],
    });

    queue.enqueueChunk(makeChunk(0, 0), [makeTerrain()]);
    queue.enqueueChunk(makeChunk(1, 0), [makeTerrain()]);
    queue.enqueueChunk(makeChunk(2, 0), [makeTerrain()]);

    await queue.flush();

    expect(writes).toEqual(["chunk:(0,0)", "chunk:(2,0)"]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("(1,0)");
    expect(errors[0]).toContain("database unavailable");
    expect(queue.pendingWrites).toBe(0);
  });
});

describe("WorldPersistenceQueue player state", () => {
  function snapshotFor(character_id: string) {
    return {
      uid: crypto.randomUUID(),
      character_id,
      state: {
        inventory: { slots: [] },
        stats: {},
        vitals: null,
        location: null,
      },
    } as unknown as Parameters<WorldPersistenceQueue["enqueuePlayerState"]>[0];
  }

  test("enqueuePlayerState resolves once that write has landed, in queue order", async () => {
    const { queue, writes } = makeRecordingQueue();
    queue.enqueueChunk(makeChunk(0, 0), [makeTerrain()]);
    const saved = queue.enqueuePlayerState(snapshotFor("char-a"));
    expect(queue.pendingWrites).toBe(2);
    await saved;
    expect(writes).toEqual(["chunk:(0,0)", "playerState:char-a"]);
  });

  test("enqueuePlayerState resolves (never rejects) once a failing write is dropped", async () => {
    const errors: string[] = [];
    const { queue, writes } = makeRecordingQueue({
      failWrites: (label) => label === "playerState:char-b",
      errors,
      retryDelaysMs: [0],
    });
    await queue.enqueuePlayerState(snapshotFor("char-b"));
    expect(writes).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("char-b");
  });
});
