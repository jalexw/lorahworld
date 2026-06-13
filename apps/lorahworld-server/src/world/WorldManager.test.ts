import { describe, expect, test } from "bun:test";
import WorldManager from "./WorldManager";
import TerrainChunkPersister from "@/terrain/TerrainChunkPersister";
import ServerConfigLoader from "@/utils/config";
import type {
  ILoadedWorldTerrain,
  IWorldRuntime,
  IWorldWorker,
} from "./world-runtime";
import type {
  TMainToWorkerMessage,
  TWorkerToMainMessage,
} from "./world-messages";
import type { Socket } from "socket.io";
import type { LorahworldServer } from "@/lorahworld-server";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { PlayerMovementEvent } from "@lorahworld/common/player";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

class FakeWorker implements IWorldWorker {
  public readonly posted: TMainToWorkerMessage[] = [];
  public terminated = false;
  private readonly listeners: ((event: { data: TWorkerToMainMessage }) => void)[] = [];

  public postMessage(message: TMainToWorkerMessage): void {
    this.posted.push(message);
  }
  public terminate(): void {
    this.terminated = true;
  }
  public addEventListener(
    _type: "message",
    listener: (event: { data: TWorkerToMainMessage }) => void,
  ): void {
    this.listeners.push(listener);
  }
  /** Test helper: simulate a message coming back from the worker. */
  public emit(message: TWorkerToMainMessage): void {
    for (const listener of this.listeners) {
      listener({ data: message });
    }
  }

  public inputKinds(): string[] {
    return this.posted
      .filter((m): m is Extract<TMainToWorkerMessage, { type: "input" }> => m.type === "input")
      .map((m) => m.kind);
  }
}

interface ISavedChunk {
  world_id: string;
  chunk_x: number;
  chunk_y: number;
  count: number;
}

interface IBroadcast {
  room: string;
  event: string;
  payload: unknown;
}

function setup(opts?: { idleShutdownMs?: number }) {
  const workers: FakeWorker[] = [];
  const saved: ISavedChunk[] = [];
  const broadcasts: IBroadcast[] = [];

  const server = {
    to: (room: string) => ({
      emit: (event: string, payload: unknown): void => {
        broadcasts.push({ room, event, payload });
      },
    }),
  } as unknown as LorahworldServer;

  const runtime: IWorldRuntime = {
    createWorker(): IWorldWorker {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
    async loadTerrain(): Promise<ILoadedWorldTerrain> {
      return { terrain: { terrains: {}, chunks: {} }, terrain_generator: "hills_v1" };
    },
    createPersister(worldId: string): TerrainChunkPersister {
      return new TerrainChunkPersister(async (chunk, terrains) => {
        saved.push({
          world_id: worldId,
          chunk_x: chunk.x,
          chunk_y: chunk.y,
          count: terrains.length,
        });
      }, noopLogger);
    },
  };

  const manager = new WorldManager({
    server,
    baseConfig: ServerConfigLoader.load(),
    defaultWorldId: "lorahworld",
    runtime,
    logger: noopLogger,
    idleShutdownMs: opts?.idleShutdownMs ?? 15_000,
  });

  return { manager, workers, saved, broadcasts };
}

function fakeSocket(id: string, query: Record<string, string> = {}): Socket {
  return {
    id,
    handshake: { query },
    join: async (): Promise<void> => {},
    leave: async (): Promise<void> => {},
  } as unknown as Socket;
}

function joinReq(username: string): JoinGameRequest {
  return {
    type: "join",
    username,
    appearance: {},
    game_server_url: "http://localhost:4269",
  } as unknown as JoinGameRequest;
}

function moveInput(username: string): ClientControlsInput {
  return {
    type: "input",
    username,
    socket_id: "socket",
    sequence: 1,
    timestamp: 1,
  } as unknown as ClientControlsInput;
}

describe("WorldManager", () => {
  test("spawns a worker on first join and forwards init then the join input", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    expect(workers.length).toBe(1);
    const worker = workers[0]!;
    expect(worker.posted[0]?.type).toBe("init");
    expect(worker.inputKinds()).toContain("join");
    expect(manager.getWorld("lorahworld")?.playerCount).toBe(1);
  });

  test("reuses the same worker for a second joiner in the same world", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();
    await manager.join(fakeSocket("s2"), joinReq("bob"));
    await flush();

    expect(workers.length).toBe(1);
    expect(manager.getWorld("lorahworld")?.playerCount).toBe(2);
  });

  test("routes move and terrain-query inputs to the joined world's worker", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    manager.move("s1", moveInput("alice"));
    expect(workers[0]!.inputKinds()).toContain("move");

    // An input from an unknown socket is dropped, not routed anywhere.
    manager.move("unknown-socket", moveInput("ghost"));
    expect(workers[0]!.inputKinds().filter((k) => k === "move").length).toBe(1);
  });

  test("tears the worker down once the last player leaves (graceful)", async () => {
    const { manager, workers } = setup({ idleShutdownMs: 0 });
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    const worker = workers[0]!;
    manager.leave(fakeSocket("s1"));

    // Loop is asked to stop gracefully and the world is dropped from the map.
    expect(worker.posted.some((m) => m.type === "shutdown")).toBe(true);
    expect(manager.activeWorldIds.length).toBe(0);

    // Once the worker acknowledges, it is terminated.
    worker.emit({ type: "stopped" });
    expect(worker.terminated).toBe(true);
  });

  test("does not tear down while players remain", async () => {
    const { manager, workers } = setup({ idleShutdownMs: 0 });
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await manager.join(fakeSocket("s2"), joinReq("bob"));
    await flush();

    manager.leave(fakeSocket("s1"));
    expect(workers[0]!.terminated).toBe(false);
    expect(manager.getWorld("lorahworld")?.playerCount).toBe(1);
    expect(workers[0]!.posted.some((m) => m.type === "shutdown")).toBe(false);
  });

  test("cancels a pending idle teardown when a player rejoins within the grace window", async () => {
    const { manager, workers } = setup({ idleShutdownMs: 10_000 });
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    manager.leave(fakeSocket("s1"));
    // Teardown is only scheduled, not yet executed.
    expect(manager.activeWorldIds.length).toBe(1);
    expect(workers[0]!.posted.some((m) => m.type === "shutdown")).toBe(false);

    await manager.join(fakeSocket("s2"), joinReq("bob"));
    await flush();

    expect(workers.length).toBe(1);
    expect(workers[0]!.terminated).toBe(false);
    expect(manager.getWorld("lorahworld")?.playerCount).toBe(1);
  });

  test("enqueues a worker's persistChunk message to the world's persister", async () => {
    const { manager, workers, saved } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    workers[0]!.emit({
      type: "persistChunk",
      chunk: { chunk_x: 3, chunk_y: -2, chunk_size: 16 },
      terrains: [{ id: "t1" }] as never,
    });

    const world = manager.getWorld("lorahworld");
    expect(world).toBeDefined();
    // Persistence is async; the persister flush settles the write.
    // (We assert via the captured saved-chunk list after a microtask.)
    await flush();
    expect(saved).toContainEqual({
      world_id: "lorahworld",
      chunk_x: 3,
      chunk_y: -2,
      count: 1,
    });
  });

  test("relays a worker's broadcast to the world's room only", async () => {
    const { manager, workers, broadcasts } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    const movement: PlayerMovementEvent = {
      type: "playerMoved",
      position: [1, 2, 3],
      velocity: [0, 0, 0],
      username: "alice",
      server_tick: 5,
      server_timestamp: 123,
      last_input_sequence: 0,
    };
    workers[0]!.emit({ type: "broadcast", event: "playerMoved", payload: movement });

    expect(broadcasts).toContainEqual({
      room: "world:lorahworld",
      event: "playerMoved",
      payload: movement,
    });
  });

  test("runs separate workers for separate worlds (handshake world_id)", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1", { world_id: "alpha" }), joinReq("alice"));
    await flush();
    await manager.join(fakeSocket("s2", { world_id: "beta" }), joinReq("bob"));
    await flush();

    expect(workers.length).toBe(2);
    expect(new Set(manager.activeWorldIds)).toEqual(new Set(["alpha", "beta"]));
  });
});
