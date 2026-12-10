import { describe, expect, test } from "bun:test";
import WorldManager, {
  SERVER_SHUTTING_DOWN_JOIN_REJECTION,
  type IPortalWorldSwapRequest,
} from "./WorldManager";
import WorldPersistenceQueue from "@/terrain/WorldPersistenceQueue";
import ServerConfigLoader from "@/tests/test-config";
import type {
  ILoadedWorldTerrain,
  IWorldRuntime,
  IWorldWorker,
} from "./world-runtime";
import type {
  TMainToWorkerMessage,
  TWorkerToMainMessage,
} from "./world-messages";
import type { IGameServerSocket } from "@/transport/GameServerTransport";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { Character, PlayerMovementEvent } from "@lorahworld/common/player";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type { ITutorialJoinPolicy } from "./tutorial-join-route";
import type {
  CharacterTutorialOutcome,
  CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";
import type { ICharacterStateStore } from "@/characters/ICharacterStateStore";
import type { IPlayerStateSnapshot } from "@lorahworld/common/GameState";
import type { PersistedCharacterState } from "@lorahworld/common/player";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createEmptyInventorySlots, createInventoryItem } from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import {
  packTerrainPayload,
  unpackTerrainPayload,
  type IPackedTerrainPayload,
} from "@lorahworld/common/Terrain";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

/** What a character who has never played carries: nothing. */
function freshPersistedState(): PersistedCharacterState {
  return {
    inventory: { slots: createEmptyInventorySlots() },
    stats: createDefaultPlayerStats(),
    equipment: null,
    skills: null,
    vitals: null,
    location: null,
  };
}

class FakeWorker implements IWorldWorker {
  public readonly posted: TMainToWorkerMessage[] = [];
  public terminated = false;
  // Like the real worker, report the state of every player who leaves
  // (on the "next tick", i.e. asynchronously) — unless a test wants to
  // drive the report itself.
  public reportLeaves = true;
  private readonly characterIds = new Map<string, string>();
  private readonly listeners: ((event: { data: TWorkerToMainMessage }) => void)[] = [];

  public postMessage(message: TMainToWorkerMessage): void {
    this.posted.push(message);
    if (message.type !== "input") {
      return;
    }
    if (message.kind === "join") {
      this.characterIds.set(message.req.uid, message.req.character.character_id);
    } else if (message.kind === "leave" && this.reportLeaves) {
      const uid: string = message.uid;
      const character_id: string | undefined = this.characterIds.get(uid);
      if (character_id) {
        queueMicrotask((): void => {
          this.emit({
            type: "persistPlayerStates",
            snapshots: [{ uid, character_id, state: freshPersistedState() }],
          });
        });
      }
    }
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
  /** The room emitted to, or the rooms of one emit to several. */
  room: string | readonly string[];
  event: string;
  payload: unknown;
}

function setup(opts?: {
  idleShutdownMs?: number;
  holdPlayerStateSaves?: boolean;
  tutorial?: ITutorialJoinPolicy;
}) {
  const workers: FakeWorker[] = [];
  const saved: ISavedChunk[] = [];
  const savedPlayerStates: IPlayerStateSnapshot[] = [];
  // With holdPlayerStateSaves, player state writes block until released
  // (to test that a rejoin waits for them).
  const heldPlayerStateSaves: (() => void)[] = [];
  const releasePlayerStateSaves = (): void => {
    for (const release of heldPlayerStateSaves.splice(0)) {
      release();
    }
  };
  const broadcasts: IBroadcast[] = [];
  const portalContacts: IPortalWorldSwapRequest[] = [];
  // Sockets connected to the fake server's main namespace, so closeWorld can
  // look kicked sockets up by id (register with connectSocket).
  const namespaceSockets = new Map<string, IFakeSocket>();

  const server = {
    to: (room: string | string[]) => ({
      emit: (event: string, payload: unknown): void => {
        broadcasts.push({ room, event, payload });
        // Deliver to the connected sockets currently in the room (any of
        // the rooms, each socket once), like Socket.IO's adapter would
        const rooms: readonly string[] = typeof room === "string" ? [room] : room;
        for (const socket of namespaceSockets.values()) {
          if (rooms.some((name) => socket.rooms.has(name))) {
            socket.received.push({ event, payload });
          }
        }
      },
    }),
    of: (_namespace: string) => ({ sockets: namespaceSockets }),
  } as unknown as IGameServer;

  const runtime: IWorldRuntime = {
    createWorker(): IWorldWorker {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
    async loadTerrain(): Promise<ILoadedWorldTerrain> {
      return {
        terrain: { terrains: {}, chunks: {} },
        blocks: { blocks: {}, chunks: {}, growth_progress: {}, revision: 0 },
        terrain_generator: "hills_v1",
        time_epoch_ms: Date.now(),
        mob_spawning: "standard",
        mob_despawning: "distant",
        movement_friction: { ground_friction: 6, air_friction: 1.2 },
        atmosphere: "overworld",
        dungeon_portals: "enabled",
        building: "enabled",
        pvp: "enabled",
        dungeon: null,
        inventory_on_death: "keep_all",
      };
    },
    createPersistenceQueue(worldId: string): WorldPersistenceQueue {
      return new WorldPersistenceQueue({
        saveChunk: async (chunk, terrains) => {
          saved.push({
            world_id: worldId,
            chunk_x: chunk.x,
            chunk_y: chunk.y,
            count: terrains.length,
          });
        },
        persistBlockEdit: async () => {},
        persistPlayerState: async (snapshot) => {
          if (opts?.holdPlayerStateSaves) {
            await new Promise<void>((resolve): void => {
              heldPlayerStateSaves.push(resolve);
            });
          }
          savedPlayerStates.push(snapshot);
          await characterStateStore.save(snapshot.character_id, snapshot.state);
        },
        logger: noopLogger,
        retryDelaysMs: [],
      });
    },
  };

  const manager = new WorldManager({
    server,
    config: ServerConfigLoader.load(),
    defaultWorldId: DEFAULT_WORLD_ID,
    runtime,
    characters: characterStore,
    characterStates: characterStateStore,
    logger: noopLogger,
    idleShutdownMs: opts?.idleShutdownMs ?? 15_000,
    ...(opts?.tutorial ? { tutorial: opts.tutorial } : {}),
    onPortalContact: (contact: IPortalWorldSwapRequest): void => {
      portalContacts.push(contact);
    },
  });

  const connectSocket = (socket: IFakeSocket): IFakeSocket => {
    namespaceSockets.set(socket.id, socket);
    return socket;
  };

  return {
    manager,
    workers,
    saved,
    savedPlayerStates,
    releasePlayerStateSaves,
    broadcasts,
    portalContacts,
    connectSocket,
  };
}

interface IFakeSocket extends IGameServerSocket {
  /** What was emitted to this socket directly (socket.emit). */
  emitted: { event: string; payload: unknown }[];
  leftRooms: string[];
  /**
   * Everything this socket heard, in order: direct emits plus the room
   * broadcasts delivered to it while it sat in the room (only for sockets
   * registered with connectSocket).
   */
  received: { event: string; payload: unknown }[];
  /** Direct emits and room joins/leaves, in order ("emit:x", "join:room"). */
  log: string[];
  /** The rooms the socket currently sits in. */
  rooms: Set<string>;
}

function fakeSocket(id: string): IFakeSocket {
  const emitted: { event: string; payload: unknown }[] = [];
  const received: { event: string; payload: unknown }[] = [];
  const leftRooms: string[] = [];
  const log: string[] = [];
  const rooms = new Set<string>();
  return {
    id,
    emitted,
    received,
    leftRooms,
    log,
    rooms,
    join: async (room: string): Promise<void> => {
      rooms.add(room);
      log.push(`join:${room}`);
    },
    leave: async (room: string): Promise<void> => {
      rooms.delete(room);
      leftRooms.push(room);
      log.push(`leave:${room}`);
    },
    emit: (event: string, payload: unknown): void => {
      emitted.push({ event, payload });
      received.push({ event, payload });
      log.push(`emit:${event}`);
    },
  } as unknown as IFakeSocket;
}

// Characters resolvable by the manager's character store, registered by joinReq.
const REGISTERED_CHARACTERS = new Map<string, Character>();

const characterStore: ICharacterStore = {
  listForUser: (owner_uid: string): Promise<readonly Character[]> =>
    Promise.resolve(
      [...REGISTERED_CHARACTERS.values()].filter((c) => c.owner_uid === owner_uid),
    ),
  get: (character_id: string): Promise<Character | null> =>
    Promise.resolve(REGISTERED_CHARACTERS.get(character_id) ?? null),
  create: (): Promise<Character> => Promise.reject(new Error("not implemented")),
  updateAppearance: (): Promise<Character | null> =>
    Promise.reject(new Error("not implemented")),
  delete: (): Promise<Character | null> =>
    Promise.reject(new Error("not implemented")),
  // Characters are new to the server ('pending') unless a test says
  // otherwise; finishing wipes what they carried, like the real query
  getTutorialStatus: (character_id: string): Promise<CharacterTutorialStatus | null> =>
    Promise.resolve(
      REGISTERED_CHARACTERS.has(character_id)
        ? (TUTORIAL_STATUSES.get(character_id) ?? "pending")
        : null,
    ),
  finishTutorial: (character_id: string, outcome: CharacterTutorialOutcome): Promise<boolean> => {
    if ((TUTORIAL_STATUSES.get(character_id) ?? "pending") !== "pending") {
      return Promise.resolve(false);
    }
    TUTORIAL_STATUSES.set(character_id, outcome);
    PERSISTED_CHARACTER_STATES.delete(character_id);
    return Promise.resolve(true);
  },
};

// Characters' tutorial statuses, by character id (unset = 'pending').
const TUTORIAL_STATUSES = new Map<string, CharacterTutorialStatus>();

// Persisted character states the manager's state store answers with,
// keyed by character id (tests seed it; nothing seeded = never played).
const PERSISTED_CHARACTER_STATES = new Map<string, PersistedCharacterState>();

const characterStateStore: ICharacterStateStore = {
  get: (character_id: string): Promise<PersistedCharacterState | null> =>
    Promise.resolve(PERSISTED_CHARACTER_STATES.get(character_id) ?? null),
  save: (
    character_id: string,
    state: PersistedCharacterState,
  ): Promise<void> => {
    PERSISTED_CHARACTER_STATES.set(character_id, state);
    return Promise.resolve();
  },
};

function joinReq(name: string): JoinGameRequest {
  const character: Character = {
    character_id: crypto.randomUUID(),
    owner_uid: crypto.randomUUID(),
    name,
    appearance: DefaultCharacterAppearance,
  };
  REGISTERED_CHARACTERS.set(character.character_id, character);
  return {
    type: "join",
    uid: character.owner_uid,
    character_id: character.character_id,
  };
}

function moveInput(uid: string): ClientControlsInput {
  return {
    type: "input",
    uid,
    socket_id: "socket",
    sequence: 1,
    timestamp: 1,
  } as unknown as ClientControlsInput;
}

describe("WorldManager player state persistence", () => {
  function joinMessagesOf(worker: FakeWorker) {
    return worker.posted.filter(
      (m): m is Extract<TMainToWorkerMessage, { type: "input"; kind: "join" }> =>
        m.type === "input" && m.kind === "join",
    );
  }

  test("a join hands the worker what the character last saved", async () => {
    const { manager, workers } = setup();
    const join = joinReq("alice");
    const persisted: PersistedCharacterState = freshPersistedState();
    persisted.inventory.slots[0] = createInventoryItem("berries", 1, 3);
    persisted.vitals = { health: 42, mana: 7 };
    persisted.location = { world_id: DEFAULT_WORLD_ID, position: [1, 2, 3] };
    PERSISTED_CHARACTER_STATES.set(join.character_id, persisted);

    await manager.join(fakeSocket("s1"), join);
    await flush();

    const [joinMessage] = joinMessagesOf(workers[0]!);
    expect(joinMessage?.req.persisted_state).toEqual(persisted);
  });

  test("a character that never played joins with nothing persisted", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("newcomer"));
    await flush();
    const [joinMessage] = joinMessagesOf(workers[0]!);
    expect(joinMessage?.req.persisted_state).toBeNull();
  });

  test("a state store failure is logged and the join proceeds fresh", async () => {
    const { manager, workers } = setup();
    const join = joinReq("unlucky");
    const originalGet = characterStateStore.get;
    characterStateStore.get = (): Promise<PersistedCharacterState | null> =>
      Promise.reject(new Error("database unavailable"));
    try {
      await manager.join(fakeSocket("s1"), join);
      await flush();
    } finally {
      characterStateStore.get = originalGet;
    }
    const [joinMessage] = joinMessagesOf(workers[0]!);
    expect(joinMessage).toBeDefined();
    expect(joinMessage?.req.persisted_state).toBeNull();
  });

  test("the state a world reports for a departed player is persisted for their character", async () => {
    const { manager, workers, savedPlayerStates } = setup();
    const join = joinReq("bob");
    const socket = fakeSocket("s1");
    await manager.join(socket, join);
    await flush();

    const worker = workers[0]!;
    worker.reportLeaves = false;
    manager.leave(socket);
    expect(worker.inputKinds()).toContain("leave");

    const carried: PersistedCharacterState = freshPersistedState();
    carried.inventory.slots[2] = createInventoryItem("stone_axe", 1, 1);
    carried.vitals = { health: 10, mana: 20 };
    carried.location = { world_id: DEFAULT_WORLD_ID, position: [5, 0, 5] };
    worker.emit({
      type: "persistPlayerStates",
      snapshots: [{ uid: join.uid, character_id: join.character_id, state: carried }],
    });
    await flush();

    expect(savedPlayerStates).toHaveLength(1);
    expect(savedPlayerStates[0]?.character_id).toBe(join.character_id);
    expect(PERSISTED_CHARACTER_STATES.get(join.character_id)).toEqual(carried);
  });

  test("a rejoin waits for the departed player's save so it never loads a stale row", async () => {
    const { manager, workers, releasePlayerStateSaves } = setup({
      holdPlayerStateSaves: true,
    });
    const join = joinReq("carol");
    const socket = fakeSocket("s1");
    await manager.join(socket, join);
    await flush();

    const worker = workers[0]!;
    worker.reportLeaves = false;
    manager.leave(socket);
    const carried: PersistedCharacterState = freshPersistedState();
    carried.inventory.slots[0] = createInventoryItem("dirt_block", 1, 12);
    worker.emit({
      type: "persistPlayerStates",
      snapshots: [{ uid: join.uid, character_id: join.character_id, state: carried }],
    });

    // The rejoin is held while the save is still in flight...
    let rejoined = false;
    const rejoin = manager
      .join(fakeSocket("s2"), {
        type: "join",
        uid: join.uid,
        character_id: join.character_id,
      })
      .then((): void => {
        rejoined = true;
      });
    await flush();
    expect(rejoined).toBeFalse();
    expect(joinMessagesOf(worker)).toHaveLength(1);

    // ...and lands with the freshly written state once it settles.
    releasePlayerStateSaves();
    await rejoin;
    await flush();
    const joins = joinMessagesOf(worker);
    expect(joins).toHaveLength(2);
    expect(joins[1]?.req.persisted_state).toEqual(carried);
  });
});

describe("WorldManager", () => {
  test("spawns a worker on first join and forwards init then the join input", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    expect(workers.length).toBe(1);
    const worker = workers[0]!;
    expect(worker.posted[0]?.type).toBe("init");
    expect(worker.inputKinds()).toContain("join");
    // The join forwarded to the worker carries the resolved character.
    const joinMessage = worker.posted.find(
      (m): m is Extract<TMainToWorkerMessage, { type: "input"; kind: "join" }> =>
        m.type === "input" && m.kind === "join",
    );
    expect(joinMessage?.req.character.name).toBe("alice");
    expect(manager.getWorld(DEFAULT_WORLD_ID)?.playerCount).toBe(1);
  });

  test("a player in god mode carries it into every world they join, until it is switched off", async () => {
    const { manager, workers } = setup();
    const god = joinReq("immortal");
    const mortal = joinReq("mortal");
    manager.setPlayerGodMode(god.uid, true);
    await manager.join(fakeSocket("s1"), god);
    await manager.join(fakeSocket("s2"), mortal);
    await flush();
    const joinOf = (uid: string) =>
      workers[0]!.posted.find(
        (m): m is Extract<TMainToWorkerMessage, { type: "input"; kind: "join" }> =>
          m.type === "input" && m.kind === "join" && m.req.uid === uid,
      );
    expect(joinOf(god.uid)?.req.god_mode).toBe(true);
    expect(joinOf(mortal.uid)?.req.god_mode).toBeUndefined();
    expect(manager.isPlayerInGodMode(god.uid)).toBeTrue();
    manager.setPlayerGodMode(god.uid, false);
    expect(manager.isPlayerInGodMode(god.uid)).toBeFalse();
  });

  test("rejects a join that names an unknown character", async () => {
    const { manager, workers } = setup();
    const socket = fakeSocket("s1");
    await manager.join(socket, {
      type: "join",
      uid: crypto.randomUUID(),
      character_id: crypto.randomUUID(),
    });
    await flush();

    expect(workers.length).toBe(0);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeDefined();
  });

  test("rejects a join that names a character owned by another user", async () => {
    const { manager, workers } = setup();
    const someoneElsesJoin = joinReq("mallory_target");
    const socket = fakeSocket("s1");
    await manager.join(socket, {
      type: "join",
      uid: crypto.randomUUID(),
      character_id: someoneElsesJoin.character_id,
    });
    await flush();

    expect(workers.length).toBe(0);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeDefined();
  });

  test("reuses the same worker for a second joiner in the same world", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();
    await manager.join(fakeSocket("s2"), joinReq("bob"));
    await flush();

    expect(workers.length).toBe(1);
    expect(manager.getWorld(DEFAULT_WORLD_ID)?.playerCount).toBe(2);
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
    expect(manager.getWorld(DEFAULT_WORLD_ID)?.playerCount).toBe(1);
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
    expect(manager.getWorld(DEFAULT_WORLD_ID)?.playerCount).toBe(1);
  });

  test("enqueues a worker's persistChunk message to the world's persister", async () => {
    const { manager, workers, saved } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    workers[0]!.emit({
      type: "persistChunk",
      chunk: { chunk_x: 3, chunk_y: -2, chunk_size: 16 },
      terrains: [{ id: "t1" }] as never,
      blocks: [],
    });

    const world = manager.getWorld(DEFAULT_WORLD_ID);
    expect(world).toBeDefined();
    // Persistence is async; the persister flush settles the write.
    // (We assert via the captured saved-chunk list after a microtask.)
    await flush();
    expect(saved).toContainEqual({
      world_id: DEFAULT_WORLD_ID,
      chunk_x: 3,
      chunk_y: -2,
      count: 1,
    });
  });

  test("forwards a clock rebase to the world's worker", async () => {
    const { manager, workers } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    expect(manager.setWorldTimeEpoch(DEFAULT_WORLD_ID, 1_700_000_000_000)).toBe(
      true,
    );
    expect(workers[0]!.posted).toContainEqual({
      type: "setWorldTimeEpoch",
      world_time_epoch_ms: 1_700_000_000_000,
    });
  });

  test("reports a clock rebase for a world that has no worker", async () => {
    const { manager, workers } = setup();
    // Nobody has joined, so no world is loaded: the caller has already
    // persisted the new time and the world will pick it up when it boots.
    expect(manager.setWorldTimeEpoch("unloaded_world", 1_700_000_000_000)).toBe(
      false,
    );
    expect(workers).toHaveLength(0);
  });

  test("relays a worker's broadcast to the world's room only", async () => {
    const { manager, workers, broadcasts } = setup();
    await manager.join(fakeSocket("s1"), joinReq("alice"));
    await flush();

    const movement: PlayerMovementEvent = {
      type: "playerMoved",
      position: [1, 2, 3],
      velocity: [0, 0, 0],
      uid: crypto.randomUUID(),
      world: DEFAULT_WORLD_ID,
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

  test("relays a broadcast for several players once, to their rooms together", async () => {
    const { manager, workers, broadcasts, connectSocket } = setup();
    const s1 = connectSocket(fakeSocket("s1"));
    const s2 = connectSocket(fakeSocket("s2"));
    const s3 = connectSocket(fakeSocket("s3"));
    const alice = joinReq("alice");
    const bob = joinReq("bob");
    await manager.join(s1, alice);
    await manager.join(s2, bob);
    await manager.join(s3, joinReq("cara"));
    await flush();

    const movement: PlayerMovementEvent = {
      type: "playerMoved",
      position: [1, 2, 3],
      velocity: [0, 0, 0],
      uid: alice.uid,
      world: DEFAULT_WORLD_ID,
      server_tick: 5,
      server_timestamp: 123,
      last_input_sequence: 0,
    };
    workers[0]!.emit({
      type: "broadcast",
      event: "playerMoved",
      payload: movement,
      to_uids: [alice.uid, bob.uid],
    });

    const relayed = broadcasts.filter((b) => b.event === "playerMoved");
    expect(relayed).toEqual([
      {
        room: [
          `world:${DEFAULT_WORLD_ID}:player:${alice.uid}`,
          `world:${DEFAULT_WORLD_ID}:player:${bob.uid}`,
        ],
        event: "playerMoved",
        payload: movement,
      },
    ]);
    const heard = (socket: IFakeSocket): boolean =>
      socket.received.some((r) => r.event === "playerMoved");
    expect([heard(s1), heard(s2), heard(s3)]).toEqual([true, true, false]);
  });

  test("closeWorld drops every socket, tears the worker down, and reports the kicked sockets", async () => {
    const { manager, workers, broadcasts, connectSocket } = setup();
    const s1 = connectSocket(fakeSocket("s1"));
    const s2 = connectSocket(fakeSocket("s2"));
    await manager.join(s1, joinReq("alice"));
    await manager.join(s2, joinReq("bob"));
    await flush();

    const worker = workers[0]!;
    const closing = manager.closeWorld(DEFAULT_WORLD_ID);
    // The worker is asked to stop; close resolves once it acknowledges.
    expect(worker.posted.some((m) => m.type === "shutdown")).toBe(true);
    worker.emit({ type: "stopped" });
    const kicked: readonly string[] = await closing;

    expect([...kicked].sort()).toEqual(["s1", "s2"]);
    expect(worker.terminated).toBe(true);
    expect(s1.leftRooms).toContain("world:lorahworld");
    expect(s2.leftRooms).toContain("world:lorahworld");
    expect(manager.activeWorldIds.length).toBe(0);
    // Nothing is announced at kick time: where the players go is only known
    // once the deletion completes (see notifyWorldDeleted).
    expect(broadcasts.filter((b) => b.event === "worldDeleted")).toHaveLength(0);
    expect(s1.emitted.filter((e) => e.event === "worldDeleted")).toHaveLength(0);
    // Kicked sockets have no association left, so their inputs are dropped.
    manager.move("s1", moveInput("alice"));
    expect(worker.inputKinds()).not.toContain("move");
  });

  test("closeWorld resolves with no kicks for a world with no worker", async () => {
    const { manager, workers } = setup();
    const kicked: readonly string[] = await manager.closeWorld("unloaded_world");
    expect(kicked).toEqual([]);
    expect(workers).toHaveLength(0);
  });

  test("notifyWorldDeleted reaches exactly the named sockets, skipping disconnected ones", async () => {
    const { manager, connectSocket } = setup();
    const kicked = connectSocket(fakeSocket("s1"));
    const bystander = connectSocket(fakeSocket("s2"));

    manager.notifyWorldDeleted(["s1", "s3-disconnected"], {
      type: "worldDeleted",
      world: DEFAULT_WORLD_ID,
      reason: "This world has been deleted by an admin.",
      destination: { kind: "world", world: DEFAULT_WORLD_ID },
    });

    const delivered = kicked.emitted.filter((e) => e.event === "worldDeleted");
    expect(delivered).toHaveLength(1);
    expect(delivered[0]!.payload).toMatchObject({
      destination: { kind: "world", world: DEFAULT_WORLD_ID },
    });
    expect(
      bystander.emitted.filter((e) => e.event === "worldDeleted"),
    ).toHaveLength(0);
  });

  test("refuses joins while a world is closing, until it is released", async () => {
    const { manager, workers, connectSocket } = setup();
    const playing = connectSocket(fakeSocket("s1"));
    await manager.join(playing, joinReq("alice"));
    await flush();

    const worker = workers[0]!;
    const closing = manager.closeWorld(DEFAULT_WORLD_ID);
    worker.emit({ type: "stopped" });
    await closing;

    // A join racing the deletion is rejected instead of spawning a worker
    // over half-deleted rows.
    const rejected = connectSocket(fakeSocket("s2"));
    await manager.join(rejected, joinReq("bob"));
    await flush();
    expect(workers).toHaveLength(1);
    const rejection = rejected.emitted.find((e) => e.event === "joinRejected");
    expect(rejection).toBeDefined();
    expect((rejection!.payload as { reason: string }).reason).toContain(
      "deleted",
    );

    // Once the deletion completes the world id is joinable again (a fresh
    // worker spawns for the regenerated world).
    manager.releaseWorld(DEFAULT_WORLD_ID);
    const rejoining = connectSocket(fakeSocket("s3"));
    await manager.join(rejoining, joinReq("carol"));
    await flush();
    expect(workers).toHaveLength(2);
    expect(
      rejoining.emitted.find((e) => e.event === "joinRejected"),
    ).toBeUndefined();
    expect(manager.getWorld(DEFAULT_WORLD_ID)?.playerCount).toBe(1);
  });
});

describe("WorldManager world swapping", () => {
  test("initiateWorldSwap tells the player's socket and routes their next join into the destination", async () => {
    const { manager, workers, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    const initiated = manager.initiateWorldSwap({
      uid: join.uid,
      from_world_id: DEFAULT_WORLD_ID,
      to_world_id: "far_realm",
      reason: "You traveled to world 'far_realm'.",
    });
    expect(initiated).toBe(true);

    const swapped = socket.emitted.filter((e) => e.event === "worldSwapped");
    expect(swapped).toHaveLength(1);
    expect(swapped[0]!.payload).toMatchObject({
      type: "worldSwapped",
      world: "far_realm",
      from_world: DEFAULT_WORLD_ID,
    });

    // The client's remount leaves, then rejoins — and lands in the
    // destination world, spinning its worker up.
    manager.leave(socket);
    const rejoinSocket = connectSocket(fakeSocket("s2"));
    await manager.join(rejoinSocket, {
      type: "join",
      uid: join.uid,
      character_id: join.character_id,
    });
    await flush();

    expect(manager.getWorld("far_realm")?.playerCount).toBe(1);
    expect(manager.getSocketWorldId("s2")).toBe("far_realm");
    expect(workers.length).toBe(2);

    // The pending destination was consumed: joining again lands in the
    // default world like any other join.
    const laterSocket = connectSocket(fakeSocket("s3"));
    await manager.join(laterSocket, {
      type: "join",
      uid: join.uid,
      character_id: join.character_id,
    });
    await flush();
    expect(manager.getSocketWorldId("s3")).toBe(DEFAULT_WORLD_ID);
  });

  test("initiateWorldSwap refuses repeats while a swap is already pending", async () => {
    const { manager, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    const swapOpts = {
      uid: join.uid,
      from_world_id: DEFAULT_WORLD_ID,
      to_world_id: "far_realm",
      reason: "You stepped through a portal to world 'far_realm'.",
    };
    expect(manager.initiateWorldSwap(swapOpts)).toBe(true);
    // The portal keeps reporting while the player stands in it; repeats are
    // swallowed instead of re-notifying the client.
    expect(manager.initiateWorldSwap(swapOpts)).toBe(false);
    expect(
      socket.emitted.filter((e) => e.event === "worldSwapped"),
    ).toHaveLength(1);
  });

  test("initiateWorldSwap refuses a same-world swap and a stale source world", async () => {
    const { manager, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    expect(
      manager.initiateWorldSwap({
        uid: join.uid,
        from_world_id: DEFAULT_WORLD_ID,
        to_world_id: DEFAULT_WORLD_ID,
        reason: "no-op",
      }),
    ).toBe(false);

    // A stale portal report from a world the player already left is dropped.
    expect(
      manager.initiateWorldSwap({
        uid: join.uid,
        from_world_id: "some_other_world",
        to_world_id: "far_realm",
        reason: "stale",
      }),
    ).toBe(false);
    expect(
      socket.emitted.filter((e) => e.event === "worldSwapped"),
    ).toHaveLength(0);
  });

  test("relays a worker's portalContacts message with the source world stamped", async () => {
    const { manager, workers, portalContacts, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    workers[0]!.emit({
      type: "portalContacts",
      contacts: [{ uid: join.uid, destination_world_id: "far_realm" }],
    });

    expect(portalContacts).toEqual([
      {
        uid: join.uid,
        from_world_id: DEFAULT_WORLD_ID,
        destination_world_id: "far_realm",
      },
    ]);
  });

  test("a pending destination that is being deleted falls back to the default world", async () => {
    const { manager, workers, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    expect(
      manager.initiateWorldSwap({
        uid: join.uid,
        from_world_id: DEFAULT_WORLD_ID,
        to_world_id: "doomed_world",
        reason: "You traveled to world 'doomed_world'.",
      }),
    ).toBe(true);

    // The destination starts being deleted before the player rejoins.
    const closing = manager.closeWorld("doomed_world");
    await closing;
    manager.leave(socket);

    const rejoinSocket = connectSocket(fakeSocket("s2"));
    await manager.join(rejoinSocket, {
      type: "join",
      uid: join.uid,
      character_id: join.character_id,
    });
    await flush();

    expect(manager.getSocketWorldId("s2")).toBe(DEFAULT_WORLD_ID);
    expect(
      rejoinSocket.emitted.find((e) => e.event === "joinRejected"),
    ).toBeUndefined();
    // No worker was ever spun up for the half-deleted world.
    expect(workers.length).toBe(1);
  });
});

describe("WorldManager world session boundary (worldJoined)", () => {
  function movementIn(world: string, uid: string): PlayerMovementEvent {
    return {
      type: "playerMoved",
      position: [1, 2, 3],
      velocity: [0, 0, 0],
      uid,
      world,
      server_tick: 5,
      server_timestamp: 123,
      last_input_sequence: 0,
    };
  }

  /** A chunk payload a world streams to one player, tagged by its chunk. */
  function chunkPayloadMessage(uid: string, chunk_x: number) {
    return {
      type: "broadcast" as const,
      event: "terrainLoaded" as const,
      to_uid: uid,
      payload: packTerrainPayload({
        type: "onLoadTerrain",
        terrain: [],
        blocks: [],
        chunks: [[chunk_x, 0]],
      }),
    };
  }

  /** The chunks a relayed terrain payload covered. */
  function payloadChunks(payload: unknown): readonly (readonly [number, number])[] {
    return unpackTerrainPayload(payload as IPackedTerrainPayload).chunks ?? [];
  }

  test("a join names the world to the socket before the socket enters its rooms", async () => {
    const { manager, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);

    expect(socket.log).toEqual([
      "emit:worldJoined",
      `join:world:${DEFAULT_WORLD_ID}`,
      `join:world:${DEFAULT_WORLD_ID}:player:${join.uid}`,
    ]);
    expect(socket.emitted[0]!.payload).toEqual({
      type: "worldJoined",
      uid: join.uid,
      character_id: join.character_id,
      world: DEFAULT_WORLD_ID,
    });
  });

  test("a refused join announces no world", async () => {
    const { manager, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    await manager.join(socket, {
      type: "join",
      uid: crypto.randomUUID(),
      character_id: crypto.randomUUID(),
    });

    expect(socket.emitted.map((e) => e.event)).toEqual(["joinRejected"]);
  });

  test("the rejoin after a swap names the destination world, on the same socket", async () => {
    const { manager, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    manager.initiateWorldSwap({
      uid: join.uid,
      from_world_id: DEFAULT_WORLD_ID,
      to_world_id: "far_realm",
      reason: "You traveled to world 'far_realm'.",
    });
    // The client keeps its socket: the remount leaves and rejoins on it
    manager.leave(socket);
    await manager.join(socket, join);

    expect(
      socket.emitted
        .filter((e) => e.event === "worldJoined" || e.event === "worldSwapped")
        .map((e) => e.payload),
    ).toEqual([
      expect.objectContaining({ type: "worldJoined", world: DEFAULT_WORLD_ID }),
      expect.objectContaining({ type: "worldSwapped", world: "far_realm" }),
      {
        type: "worldJoined",
        uid: join.uid,
        character_id: join.character_id,
        world: "far_realm",
      },
    ]);
    expect([...socket.rooms]).toEqual([
      "world:far_realm",
      `world:far_realm:player:${join.uid}`,
    ]);
  });

  test("a swap destination deleted mid-swap is reported as the default world it fell back to", async () => {
    const { manager, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();

    manager.initiateWorldSwap({
      uid: join.uid,
      from_world_id: DEFAULT_WORLD_ID,
      to_world_id: "doomed_world",
      reason: "You traveled to world 'doomed_world'.",
    });
    await manager.closeWorld("doomed_world");
    manager.leave(socket);
    await manager.join(socket, join);

    const joined = socket.emitted.filter((e) => e.event === "worldJoined");
    expect(joined.at(-1)!.payload).toEqual({
      type: "worldJoined",
      uid: join.uid,
      character_id: join.character_id,
      world: DEFAULT_WORLD_ID,
    });
  });

  test("the old world's tail arrives before worldJoined and nothing of it after", async () => {
    const { manager, workers, connectSocket } = setup();
    const socket = connectSocket(fakeSocket("s1"));
    const join = joinReq("alice");
    await manager.join(socket, join);
    await flush();
    const oldWorker = workers[0]!;

    manager.initiateWorldSwap({
      uid: join.uid,
      from_world_id: DEFAULT_WORLD_ID,
      to_world_id: "far_realm",
      reason: "You stepped through a portal to world 'far_realm'.",
    });
    // Until the client's remount sends its leave, the old world keeps
    // talking to the player: these reach the socket after worldSwapped
    oldWorker.emit({
      type: "broadcast",
      event: "playerMoved",
      payload: movementIn(DEFAULT_WORLD_ID, join.uid),
    });
    oldWorker.emit(chunkPayloadMessage(join.uid, 1));

    manager.leave(socket);
    // Answers the old world sends after the leave (a terrain query it was
    // still working on) have no room to reach the socket through
    oldWorker.emit(chunkPayloadMessage(join.uid, 2));
    oldWorker.emit({
      type: "broadcast",
      event: "playerMoved",
      payload: movementIn(DEFAULT_WORLD_ID, crypto.randomUUID()),
    });

    await manager.join(socket, join);
    await flush();
    const newWorker = workers[1]!;
    newWorker.emit({
      type: "broadcast",
      event: "playerMoved",
      payload: movementIn("far_realm", join.uid),
    });
    newWorker.emit(chunkPayloadMessage(join.uid, 3));

    const heard = socket.received.map((e) => e.event);
    const swappedAt = heard.indexOf("worldSwapped");
    const joinedAt = heard.lastIndexOf("worldJoined");
    // The stale tail sits between the swap and the new world's boundary...
    expect(heard.slice(swappedAt, joinedAt)).toEqual([
      "worldSwapped",
      "playerMoved",
      "terrainLoaded",
    ]);
    // ...and everything after the boundary is the destination's
    const after = socket.received.slice(joinedAt + 1);
    expect(after.map((e) => e.event)).toEqual(["playerMoved", "terrainLoaded"]);
    expect((after[0]!.payload as PlayerMovementEvent).world).toBe("far_realm");
    expect(payloadChunks(after[1]!.payload)).toEqual([[3, 0]]);
    // The chunk the old world answered after the leave never arrived
    expect(
      socket.received.some(
        (e) =>
          e.event === "terrainLoaded" &&
          JSON.stringify(payloadChunks(e.payload)) === "[[2,0]]",
      ),
    ).toBe(false);
  });
});

describe("WorldManager admin player commands", () => {
  test("looks connected players up by socket, character name (any case) or uid", async () => {
    const { manager } = setup();
    const alice = joinReq("Alice Wonder");
    await manager.join(fakeSocket("s1"), alice);
    await flush();

    expect(manager.getSocketPlayer("s1")).toEqual({
      uid: alice.uid,
      world_id: DEFAULT_WORLD_ID,
      character_name: "Alice Wonder",
    });
    expect(manager.getSocketPlayer("lobby-socket")).toBeNull();
    expect(manager.findConnectedPlayer("alice wonder")?.uid).toBe(alice.uid);
    expect(manager.findConnectedPlayer(alice.uid)?.character_name).toBe(
      "Alice Wonder",
    );
    expect(manager.findConnectedPlayer("Bob")).toBeNull();
    expect(manager.findConnectedPlayer("   ")).toBeNull();
  });

  test("runs a command in the world's worker and resolves with its answer", async () => {
    const { manager, workers } = setup();
    const alice = joinReq("alice");
    await manager.join(fakeSocket("s1"), alice);
    await flush();

    const worker = workers[0]!;
    const pending = manager.runAdminPlayerCommand(DEFAULT_WORLD_ID, {
      type: "giveItem",
      uid: alice.uid,
      item_type_id: "dirt_block",
      quantity: 3,
    });
    const sent = worker.posted.find(
      (
        m,
      ): m is Extract<
        TMainToWorkerMessage,
        { type: "input"; kind: "adminPlayerCommand" }
      > => m.type === "input" && m.kind === "adminPlayerCommand",
    );
    expect(sent?.command).toMatchObject({
      type: "giveItem",
      uid: alice.uid,
      item_type_id: "dirt_block",
      quantity: 3,
    });
    const request_id: string = sent!.command.request_id;
    expect(request_id.length).toBeGreaterThan(0);

    // An answer to some other request is ignored; ours settles the promise
    worker.emit({
      type: "adminPlayerCommandResults",
      results: [
        { request_id: "someone-else", ok: false, code: "dead" },
        {
          request_id,
          ok: true,
          type: "giveItem",
          uid: alice.uid,
          item_type_id: "dirt_block",
          given: 3,
          remaining: 0,
        },
      ],
    });
    expect(await pending).toEqual({
      request_id,
      ok: true,
      type: "giveItem",
      uid: alice.uid,
      item_type_id: "dirt_block",
      given: 3,
      remaining: 0,
    });
  });

  test("answers world_unavailable for a world that is not running", async () => {
    const { manager } = setup();
    const result = await manager.runAdminPlayerCommand("nowhere", {
      type: "healPlayer",
      uid: crypto.randomUUID(),
    });
    expect(result).toMatchObject({ ok: false, code: "world_unavailable" });
  });

  test("settles commands still in flight as unavailable when the worker is torn down", async () => {
    const { manager, workers } = setup({ idleShutdownMs: 0 });
    const alice = joinReq("alice");
    await manager.join(fakeSocket("s1"), alice);
    await flush();

    const pending = manager.runAdminPlayerCommand(DEFAULT_WORLD_ID, {
      type: "healPlayer",
      uid: alice.uid,
    });
    manager.leave(fakeSocket("s1"));
    workers[0]!.emit({ type: "stopped" });

    expect(await pending).toMatchObject({ ok: false, code: "world_unavailable" });
  });
});

describe("WorldManager and the tutorial", () => {
  const TUTORIAL = "tutorial";
  const policy = (enabled: boolean = true): ITutorialJoinPolicy => ({ world_id: TUTORIAL, enabled });

  function joinMessagesOf(worker: FakeWorker) {
    return worker.posted.filter(
      (m): m is Extract<TMainToWorkerMessage, { type: "input"; kind: "join" }> =>
        m.type === "input" && m.kind === "join",
    );
  }

  /** Swap out through the tutorial's rift, leave and rejoin (as the client does). */
  async function stepThroughRift(
    manager: WorldManager,
    connectSocket: (socket: IFakeSocket) => IFakeSocket,
    socket: IFakeSocket,
    join: JoinGameRequest,
  ): Promise<IFakeSocket> {
    expect(
      manager.initiateWorldSwap({
        uid: join.uid,
        from_world_id: TUTORIAL,
        to_world_id: DEFAULT_WORLD_ID,
        reason: "rift",
        completes_tutorial: true,
      }),
    ).toBe(true);
    manager.leave(socket);
    const rejoin = connectSocket(fakeSocket(`rejoin-${join.uid}`));
    await manager.join(rejoin, join);
    await flush();
    return rejoin;
  }

  test("sends a new character into the tutorial world", async () => {
    const { manager, connectSocket } = setup({ tutorial: policy() });
    const join = joinReq("newcomer");
    await manager.join(connectSocket(fakeSocket("s1")), join);
    await flush();
    expect(manager.getSocketWorldId("s1")).toBe(TUTORIAL);
    expect(TUTORIAL_STATUSES.get(join.character_id)).toBeUndefined();
  });

  test("brings a character who left partway back to where they were", async () => {
    const { manager, workers, connectSocket } = setup({ tutorial: policy() });
    const join = joinReq("returning");
    const persisted = freshPersistedState();
    persisted.location = { world_id: TUTORIAL, position: [30, 2, 5] };
    persisted.vitals = { health: 90, mana: 50 };
    persisted.tutorial = { step_id: "arm", defeated: 0 };
    PERSISTED_CHARACTER_STATES.set(join.character_id, persisted);
    await manager.join(connectSocket(fakeSocket("s1")), join);
    await flush();
    expect(manager.getSocketWorldId("s1")).toBe(TUTORIAL);
    expect(joinMessagesOf(workers[0]!)[0]?.req.persisted_state).toEqual(persisted);
  });

  test("the rift out finishes it: into the default world, afresh, for good", async () => {
    const { manager, workers, connectSocket } = setup({ tutorial: policy() });
    const join = joinReq("graduate");
    const socket = connectSocket(fakeSocket("s1"));
    await manager.join(socket, join);
    await flush();
    // What they carried in the tutorial is saved as they leave it...
    const carried = freshPersistedState();
    carried.inventory.slots[0] = createInventoryItem("iron_sword", 1, 1);
    carried.location = { world_id: TUTORIAL, position: [10.5, 0, 26.5] };
    carried.tutorial = { step_id: "rift", defeated: 0 };
    PERSISTED_CHARACTER_STATES.set(join.character_id, carried);
    const rejoin = await stepThroughRift(manager, connectSocket, socket, join);

    expect(manager.getSocketWorldId(rejoin.id)).toBe(DEFAULT_WORLD_ID);
    expect(TUTORIAL_STATUSES.get(join.character_id)).toBe("completed");
    // ...and wiped on the way out: they arrive like a brand new character
    expect(PERSISTED_CHARACTER_STATES.has(join.character_id)).toBe(false);
    const arrivals = workers.flatMap((worker) =>
      joinMessagesOf(worker).filter((message) => message.req.uid === join.uid),
    );
    expect(arrivals).toHaveLength(2);
    expect(arrivals[1]!.req.persisted_state).toBeNull();

    // Every later join lands in the default world
    manager.leave(rejoin);
    await manager.join(connectSocket(fakeSocket("s3")), join);
    await flush();
    expect(manager.getSocketWorldId("s3")).toBe(DEFAULT_WORLD_ID);
  });

  test("there is no way back: nobody is swapped into the tutorial", async () => {
    const { manager, connectSocket } = setup({ tutorial: policy() });
    const join = joinReq("veteran");
    TUTORIAL_STATUSES.set(join.character_id, "completed");
    await manager.join(connectSocket(fakeSocket("s1")), join);
    await flush();
    expect(manager.getSocketWorldId("s1")).toBe(DEFAULT_WORLD_ID);
    expect(
      manager.initiateWorldSwap({
        uid: join.uid,
        from_world_id: DEFAULT_WORLD_ID,
        to_world_id: TUTORIAL,
        reason: "back",
      }),
    ).toBe(false);
    expect(manager.tutorialWorldId).toBe(TUTORIAL);
  });

  test("a stray save from the tutorial never follows a character out of it", async () => {
    const { manager, workers, connectSocket } = setup({ tutorial: policy() });
    const join = joinReq("late-save");
    TUTORIAL_STATUSES.set(join.character_id, "completed");
    const stray = freshPersistedState();
    stray.inventory.slots[0] = createInventoryItem("iron_sword", 1, 1);
    stray.location = { world_id: TUTORIAL, position: [10, 0, 26] };
    PERSISTED_CHARACTER_STATES.set(join.character_id, stray);
    await manager.join(connectSocket(fakeSocket("s1")), join);
    await flush();
    expect(manager.getSocketWorldId("s1")).toBe(DEFAULT_WORLD_ID);
    expect(joinMessagesOf(workers[0]!)[0]?.req.persisted_state).toBeNull();
  });

  test("an admin's swap out of the tutorial skips it, and also starts them afresh", async () => {
    const { manager, connectSocket } = setup({ tutorial: policy() });
    const join = joinReq("skipper");
    const socket = connectSocket(fakeSocket("s1"));
    await manager.join(socket, join);
    await flush();
    PERSISTED_CHARACTER_STATES.set(join.character_id, freshPersistedState());
    expect(
      manager.initiateWorldSwap({
        uid: join.uid,
        from_world_id: TUTORIAL,
        to_world_id: "far_realm",
        reason: "admin",
      }),
    ).toBe(true);
    manager.leave(socket);
    await manager.join(connectSocket(fakeSocket("s2")), join);
    await flush();
    expect(manager.getSocketWorldId("s2")).toBe("far_realm");
    expect(TUTORIAL_STATUSES.get(join.character_id)).toBe("skipped");
    expect(PERSISTED_CHARACTER_STATES.has(join.character_id)).toBe(false);
  });

  test("with the tutorial disabled, a new character skips it for the default world", async () => {
    const { manager, connectSocket } = setup({ tutorial: policy(false) });
    const join = joinReq("hurried");
    await manager.join(connectSocket(fakeSocket("s1")), join);
    await flush();
    expect(manager.getSocketWorldId("s1")).toBe(DEFAULT_WORLD_ID);
    expect(TUTORIAL_STATUSES.get(join.character_id)).toBe("skipped");
  });

  test("refuses the join when the tutorial cannot be left behind cleanly", async () => {
    const { manager, connectSocket } = setup({ tutorial: policy(false) });
    const join = joinReq("unlucky");
    const original = characterStore.finishTutorial;
    characterStore.finishTutorial = (): Promise<boolean> => Promise.reject(new Error("database unavailable"));
    const socket = connectSocket(fakeSocket("s1"));
    try {
      await manager.join(socket, join);
      await flush();
    } finally {
      characterStore.finishTutorial = original;
    }
    expect(manager.getSocketWorldId("s1")).toBeNull();
    expect(socket.emitted.some((e) => e.event === "joinRejected")).toBe(true);
  });
});

describe("WorldManager autosave", () => {
  test("asks every running world to autosave, and writes what it reports", async () => {
    const { manager, workers, savedPlayerStates } = setup();
    const join = joinReq("dora");
    await manager.join(fakeSocket("s1"), join);
    await flush();
    const worker = workers[0]!;

    expect(manager.autosaveNow()).toBe(1);
    expect(worker.posted.filter((m) => m.type === "autosave")).toHaveLength(1);

    const carried: PersistedCharacterState = freshPersistedState();
    carried.inventory.slots[0] = createInventoryItem("berries", 1, 5);
    worker.emit({
      type: "autosavePlayerStates",
      snapshots: [{ uid: join.uid, character_id: join.character_id, state: carried }],
    });
    await flush();
    expect(savedPlayerStates.map((s) => s.character_id)).toEqual([join.character_id]);
    expect(PERSISTED_CHARACTER_STATES.get(join.character_id)).toEqual(carried);
  });

  test("a world still spawning is not asked", async () => {
    const { manager, workers } = setup();
    // The join is not awaited: the world is still loading its terrain
    void manager.join(fakeSocket("s1"), joinReq("eve"));
    expect(manager.autosaveNow()).toBe(0);
    await flush();
    expect(manager.autosaveNow()).toBe(1);
    expect(workers[0]!.posted.filter((m) => m.type === "autosave")).toHaveLength(1);
  });

  test("an autosave never stands in for a departure's save: the rejoin waits for the leave's write", async () => {
    const { manager, workers, releasePlayerStateSaves } = setup({
      holdPlayerStateSaves: true,
    });
    const join = joinReq("frank");
    const socket = fakeSocket("s1");
    await manager.join(socket, join);
    await flush();
    const worker = workers[0]!;
    worker.reportLeaves = false;

    manager.leave(socket);
    // An autosave the world took before it handled the leave...
    const autosaved: PersistedCharacterState = freshPersistedState();
    autosaved.inventory.slots[0] = createInventoryItem("dirt_block", 1, 1);
    worker.emit({
      type: "autosavePlayerStates",
      snapshots: [{ uid: join.uid, character_id: join.character_id, state: autosaved }],
    });
    // ...then the leave itself
    const carried: PersistedCharacterState = freshPersistedState();
    carried.inventory.slots[0] = createInventoryItem("dirt_block", 1, 9);
    worker.emit({
      type: "persistPlayerStates",
      snapshots: [{ uid: join.uid, character_id: join.character_id, state: carried }],
    });

    let rejoined = false;
    const rejoin = manager
      .join(fakeSocket("s2"), { type: "join", uid: join.uid, character_id: join.character_id })
      .then((): void => {
        rejoined = true;
      });
    await flush();
    // The autosave's write lands first; the rejoin still waits for the leave's
    releasePlayerStateSaves();
    await flush();
    await flush();
    expect(rejoined).toBeFalse();

    releasePlayerStateSaves();
    await rejoin;
    await flush();
    const joins = worker.posted.filter(
      (m): m is Extract<TMainToWorkerMessage, { type: "input"; kind: "join" }> =>
        m.type === "input" && m.kind === "join",
    );
    expect(joins).toHaveLength(2);
    expect(joins[1]?.req.persisted_state).toEqual(carried);
  });
});

describe("WorldManager shutdown", () => {
  test("stops every world and saves the players still in them", async () => {
    const { manager, workers, savedPlayerStates, connectSocket } = setup();
    const alice = joinReq("alice");
    const bob = joinReq("bob");
    const s1 = connectSocket(fakeSocket("s1"));
    const s2 = connectSocket(fakeSocket("s2"));
    await manager.join(s1, alice);
    await manager.join(s2, bob);
    await flush();
    const worker = workers[0]!;

    const stopping = manager.shutdown();
    expect(manager.isShuttingDown).toBe(true);
    expect(worker.posted.some((m) => m.type === "shutdown")).toBe(true);
    // The world saves everyone still in it as it stops, then acknowledges
    worker.emit({
      type: "persistPlayerStates",
      snapshots: [alice, bob].map((join) => ({
        uid: join.uid,
        character_id: join.character_id,
        state: freshPersistedState(),
      })),
    });
    worker.emit({ type: "stopped" });
    const summary = await stopping;

    expect(summary).toEqual({ worlds: 1, players: 2 });
    expect(worker.terminated).toBe(true);
    expect(savedPlayerStates.map((s) => s.character_id).sort()).toEqual(
      [alice.character_id, bob.character_id].sort(),
    );
    expect(manager.activeWorldIds).toEqual([]);
    expect(s1.leftRooms).toContain("world:lorahworld");
    // Their sockets are dropped from the world: nothing more reaches it
    manager.move("s1", moveInput("alice"));
    expect(worker.inputKinds()).not.toContain("move");
    // ...and nothing autosaves any more
    expect(manager.autosaveNow()).toBe(0);
  });

  test("refuses joins from then on, without spawning a world", async () => {
    const { manager, workers } = setup();
    await manager.shutdown();
    const socket = fakeSocket("s1");
    await manager.join(socket, joinReq("late"));
    expect(socket.emitted).toEqual([
      { event: "joinRejected", payload: { reason: SERVER_SHUTTING_DOWN_JOIN_REJECTION } },
    ]);
    expect(workers).toHaveLength(0);
  });

  test("a join that was loading its character when the shutdown began is refused too", async () => {
    const { manager, workers } = setup();
    const socket = fakeSocket("s1");
    const joining = manager.join(socket, joinReq("midway"));
    const stopping = manager.shutdown();
    await joining;
    await stopping;
    expect(socket.emitted.map((e) => e.event)).toEqual(["joinRejected"]);
    expect(workers).toHaveLength(0);
  });
});
