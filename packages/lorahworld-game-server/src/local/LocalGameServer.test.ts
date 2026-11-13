// LocalGameServer.test.ts
//
// The local game server end to end, as the client runs it offline: the
// page's LocalClientSocket on one side, the worker's serveLocalGameServer on
// the other, joined by a stand-in for the Web Worker boundary that clones
// every message and delivers it as a task of its own (what postMessage
// does). Nothing in between is faked: the storage, the world manager, the
// socket handlers and the worlds' game loops are the real ones.

import { afterEach, describe, expect, test } from "bun:test";
import { TUTORIAL_WORLD_ID } from "@lorahworld/common/Tutorial";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { unpackTerrainPayload } from "@lorahworld/common/Terrain";
import type { ServerToClientEvents } from "@lorahworld/common/SocketEvents";
import { setGameServerLogger } from "@/utils/logger";
import createLocalGameServer, { type ILocalGameServer } from "./create-local-game-server";
import LocalClientSocket, { type ILocalGameServerWorker } from "./LocalClientSocket";
import serveLocalGameServer from "./local-game-server-worker";
import type {
  TLocalGameServerWorkerRequest,
  TLocalGameServerWorkerResponse,
} from "./local-game-server-worker";

const UID = "11111111-1111-4111-8111-111111111111" as const;

setGameServerLogger({ log: () => {}, warn: () => {}, error: () => {}, verbose: () => {} });

/** A "worker" on this thread: messages are cloned and delivered as tasks, both ways. */
function createLoopbackWorker(): ILocalGameServerWorker {
  const pageListeners: ((event: { data: unknown }) => void)[] = [];
  const workerListeners: ((event: { data: unknown }) => void)[] = [];
  let terminated = false;
  const deliver = (
    listeners: ((event: { data: unknown }) => void)[],
    message: unknown,
  ): void => {
    const data: unknown = structuredClone(message);
    setTimeout((): void => {
      if (!terminated) {
        for (const listener of listeners) {
          listener({ data });
        }
      }
    }, 0);
  };
  serveLocalGameServer({
    postMessage: (message: TLocalGameServerWorkerResponse): void => deliver(pageListeners, message),
    addEventListener: (_type, listener): void => {
      workerListeners.push(listener);
    },
  });
  return {
    postMessage: (message: TLocalGameServerWorkerRequest): void =>
      deliver(workerListeners, message),
    addEventListener: (type: string, listener: (event: never) => void): void => {
      if (type === "message") {
        pageListeners.push(listener as (event: { data: unknown }) => void);
      }
    },
    terminate: (): void => {
      terminated = true;
    },
  };
}

/** Resolves with the payload of the socket's next `event` (or rejects after a while). */
function next<E extends keyof ServerToClientEvents>(
  socket: LocalClientSocket,
  event: E,
  timeoutMs: number = 5_000,
): Promise<Parameters<ServerToClientEvents[E]>[0]> {
  return new Promise((resolve, reject): void => {
    const timer = setTimeout(
      (): void => reject(new Error(`No '${event}' within ${timeoutMs}ms.`)),
      timeoutMs,
    );
    const listener = (payload: unknown): void => {
      clearTimeout(timer);
      socket.off(event, listener as never);
      resolve(payload as Parameters<ServerToClientEvents[E]>[0]);
    };
    socket.on(event, listener as never);
  });
}

function connected(socket: LocalClientSocket): Promise<void> {
  return new Promise((resolve, reject): void => {
    socket.on("connect", (): void => resolve());
    socket.on("connect_error", (e: Error): void => reject(e));
    socket.connect();
  });
}

describe("createLocalGameServer", () => {
  let server: ILocalGameServer | null = null;

  afterEach(async () => {
    await server?.close();
    server = null;
  });

  test("stores the default and tutorial worlds and seeds the admins", async () => {
    server = await createLocalGameServer({ tutorial: true, adminUids: [UID] });
    const worldIds = (await server.storage.worlds.list()).map((world) => world.id);
    expect(worldIds).toContain(DEFAULT_WORLD_ID);
    expect(worldIds).toContain(TUTORIAL_WORLD_ID);
    expect(await server.storage.admins.isAdmin(UID)).toBe(true);
    expect(server.config.max_players).toBe(1);
  });

  test("leaves the tutorial world out when the tutorial is off", async () => {
    server = await createLocalGameServer({ tutorial: false });
    const worldIds = (await server.storage.worlds.list()).map((world) => world.id);
    expect(worldIds).toEqual([DEFAULT_WORLD_ID]);
  });
});

describe("a session against the local game server", () => {
  test("a player creates a character, joins, spawns, receives terrain and moves", async () => {
    const socket = new LocalClientSocket({
      worker: createLoopbackWorker(),
      server: { tutorial: false, adminUids: [UID] },
      handshake: { uid: UID },
    });
    expect(socket.connected).toBe(false);
    await connected(socket);
    expect(socket.connected).toBe(true);
    expect(typeof socket.id).toBe("string");

    // An acknowledged event answers through the timeout wrapper
    const pong = await new Promise<Error | null>((resolve): void => {
      socket.timeout(2_000).emit("chatPing", (err: Error | null): void => resolve(err));
    });
    expect(pong).toBeNull();

    const config = next(socket, "serverConfig");
    socket.emit("queryServerConfig");
    expect((await config).config.server_name).toBe("lorahworld-local");

    const created = next(socket, "characterCreated");
    socket.emit("createCharacter", { type: "createCharacter", name: "Lorah" });
    const { character } = await created;
    expect(character.name).toBe("Lorah");
    expect(character.owner_uid).toBe(UID);

    const joined = next(socket, "worldJoined");
    const spawned = next(socket, "playerSpawned");
    const terrain = next(socket, "terrainLoaded");
    socket.emit("playerJoin", {
      type: "join",
      uid: UID,
      character_id: character.character_id,
    });
    expect((await joined).world).toBe(DEFAULT_WORLD_ID);
    expect((await spawned).uid).toBe(UID);

    // Packed terrain crosses the boundary with its typed arrays intact
    const loaded = unpackTerrainPayload(await terrain);
    expect(loaded.terrain.length).toBeGreaterThan(0);
    expect(loaded.chunks?.length ?? 0).toBeGreaterThan(0);

    // The world's ticks keep reaching the player
    const moved = await next(socket, "playerMoved");
    expect(moved).toBeDefined();

    // An admin command (the player is the admin of their own server)
    const time = await new Promise<{ err: Error | null; response: unknown }>((resolve): void => {
      socket
        .timeout(2_000)
        .emit("setTime", 0.25, undefined, (err: Error | null, response: unknown): void =>
          resolve({ err, response }),
        );
    });
    expect(time.err).toBeNull();
    expect((time.response as { ok: boolean }).ok).toBe(true);

    const disconnected = new Promise<string>((resolve): void => {
      socket.on("disconnect", (reason: string): void => resolve(reason));
    });
    socket.terminate();
    expect(await disconnected).toBe("io client disconnect");
    expect(socket.connected).toBe(false);
  }, 20_000);

  test("a new character starts in the tutorial world when it is on", async () => {
    const socket = new LocalClientSocket({
      worker: createLoopbackWorker(),
      server: { tutorial: true },
      handshake: { uid: UID },
    });
    await connected(socket);
    const created = next(socket, "characterCreated");
    socket.emit("createCharacter", { type: "createCharacter", name: "Newcomer" });
    const { character } = await created;
    const joined = next(socket, "worldJoined");
    socket.emit("playerJoin", {
      type: "join",
      uid: UID,
      character_id: character.character_id,
    });
    expect((await joined).world).toBe(TUTORIAL_WORLD_ID);
    socket.terminate();
  }, 20_000);
});
