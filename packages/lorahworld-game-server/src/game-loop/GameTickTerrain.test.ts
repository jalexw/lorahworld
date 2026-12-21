import { describe, expect, test } from "bun:test";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type {
  OnLoadTerrainEvent,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { ChunkCoordinates } from "@lorahworld/common/ChunkCoordinates";
import type { IGameTickHooks } from "./IGameTickHooks";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { TGameTickInput } from "./TGameTickEvaluator";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";

const server_config = ServerConfigLoader.load();

const silentLogger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: () => {},
};

interface ITerrainTickHarness {
  state: ILorahworldServerGameState;
  terrainEvents: OnLoadTerrainEvent[];
  // Recipient uid of each terrainLoaded broadcast, aligned with terrainEvents
  terrainRecipients: (string | undefined)[];
  generatedChunks: ChunkCoordinates[];
  runTick: (opts?: {
    inputs?: readonly TGameTickInput[];
    terrain_queries?: NonNullable<
      Parameters<typeof gameTick>[0]["terrain_queries"]
    >;
  }) => void;
}

const exampleWorld = 'example' as const;

function makeHarness(): ITerrainTickHarness {
  const terrainEvents: OnLoadTerrainEvent[] = [];
  const terrainRecipients: (string | undefined)[] = [];
  const generatedChunks: ChunkCoordinates[] = [];
  const broadcaster: IGameTickStateBroadcaster = createNoOpGameTickStateBroadcaster({
    terrainLoaded: (event, to_uid) => {
      terrainEvents.push(event);
      terrainRecipients.push(to_uid);
    },
  })
  const hooks: IGameTickHooks = {
    onChunkTerrainGenerated: (chunk) => {
      generatedChunks.push(chunk);
    },
  };

  const harness: ITerrainTickHarness = {
    state: structuredClone(createDefaultGameState(exampleWorld)),
    terrainEvents,
    terrainRecipients,
    generatedChunks,
    runTick: ({ inputs = [], terrain_queries = [] } = {}) => {
      const result = gameTick({
        state: harness.state,
        inputs,
        terrain_queries,
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        hooks,
        logger: silentLogger,
      });
      harness.state = result.state;
    },
  };
  return harness;
}

const JOIN_UID = crypto.randomUUID();
const JOIN_REQUEST: WorldJoinRequest = {
  type: "join",
  uid: JOIN_UID,
  character: {
    character_id: crypto.randomUUID(),
    owner_uid: JOIN_UID,
    name: "example",
    appearance: DefaultCharacterAppearance,
  },
};

describe("game tick terrain broadcasting", () => {
  test("joining broadcasts surrounding terrain and persists generated chunks", () => {
    const harness = makeHarness();
    harness.runTick({ inputs: [JOIN_REQUEST] });

    expect(harness.terrainEvents.length).toBeGreaterThan(0);
    const firstEvent = harness.terrainEvents[0]!;
    expect(firstEvent.terrain.length).toBeGreaterThan(0);
    // The payload targets the joining player, not the whole world
    expect(harness.terrainRecipients[0]).toBe(JOIN_UID);
    // ...and names the chunks it covers so the client can deduplicate
    expect(firstEvent.chunks?.length).toBeGreaterThan(0);
    // Every generated chunk was reported for persistence
    expect(harness.generatedChunks.length).toBeGreaterThan(0);
    // ...and every broadcast terrain definition is now part of the state
    for (const terrain of firstEvent.terrain) {
      expect(harness.state.terrain.terrains[terrain.id]).toEqual(
        terrain as TerrainDefinition,
      );
    }
  });

  test("idle ticks do not rebroadcast terrain", () => {
    const harness = makeHarness();
    harness.runTick({ inputs: [JOIN_REQUEST] });

    // Run ticks until the player has spawned with a position
    let spawnTicks = 0;
    while (
      !harness.state.player_positions[JOIN_REQUEST.uid] &&
      spawnTicks < 5 * server_config.respawn_time
    ) {
      harness.runTick();
      spawnTicks++;
    }
    expect(harness.state.player_positions[JOIN_REQUEST.uid]).toBeDefined();

    const eventsAfterSpawn = harness.terrainEvents.length;
    // Standing still inside one chunk must not stream more terrain
    for (let i = 0; i < 10; i++) {
      harness.runTick();
    }
    expect(harness.terrainEvents.length).toBe(eventsAfterSpawn);
  });

  test("crossing into a new chunk streams the new surroundings", () => {
    const harness = makeHarness();
    harness.runTick({ inputs: [JOIN_REQUEST] });
    let spawnTicks = 0;
    while (
      !harness.state.player_positions[JOIN_REQUEST.uid] &&
      spawnTicks < 5 * server_config.respawn_time
    ) {
      harness.runTick();
      spawnTicks++;
    }
    const movement = harness.state.player_positions[JOIN_REQUEST.uid];
    expect(movement).toBeDefined();

    // Stand just west of the spawn chunk's eastern border (flat plaza ground),
    // before the mouth of the spawn town's east road, where nothing ever stands
    const chunk_size = server_config.chunk_size;
    movement!.position = [chunk_size - 0.5, 0, 0.5];
    movement!.velocity = [0, 0, 0];
    harness.runTick();

    const eventsBeforeRoam = harness.terrainEvents.length;
    const chunksBeforeRoam = harness.generatedChunks.length;

    // Walk east through real inputs until the player crosses into chunk (1,0)
    const walkEast: ClientControlsInput = {
      type: "input",
      uid: JOIN_REQUEST.uid,
      socket_id: "test-socket",
      sequence: 1,
      timestamp: Date.now(),
      moveForward: false,
      moveBackward: false,
      moveLeft: false,
      moveRight: true,
      jump: false,
      crouch: false,
      sprint: false,
      cameraYaw: Math.PI, // legacy world-axis heading
    };
    harness.runTick({ inputs: [walkEast] });
    let walkTicks = 0;
    while (
      harness.state.player_positions[JOIN_REQUEST.uid]!.position[0] <
        chunk_size &&
      walkTicks < 100
    ) {
      harness.runTick();
      walkTicks++;
    }
    expect(
      harness.state.player_positions[JOIN_REQUEST.uid]!.position[0],
    ).toBeGreaterThanOrEqual(chunk_size);

    expect(harness.terrainEvents.length).toBeGreaterThan(eventsBeforeRoam);
    expect(harness.generatedChunks.length).toBeGreaterThan(chunksBeforeRoam);
    // The freshly streamed terrain reaches render distance east of the new chunk
    const easternChunkId =
      `(${1 + server_config.chunk_render_distance},${0})` as const;
    const easternChunkTerrainIds = harness.state.terrain.chunks[easternChunkId];
    expect(easternChunkTerrainIds).toBeDefined();
    expect(easternChunkTerrainIds!.length).toBeGreaterThan(0);

    // Only the column entering range is pushed, not the whole square again:
    // the client still holds the rest from earlier pushes
    const roamEvents = harness.terrainEvents.slice(eventsBeforeRoam);
    expect(roamEvents).toHaveLength(1);
    const r = server_config.chunk_render_distance;
    const pushed = [...roamEvents[0]!.chunks!].sort((a, b) => a[1] - b[1]);
    expect(pushed).toEqual(
      Array.from({ length: 2 * r + 1 }, (_, i): [number, number] => [1 + r, i - r]),
    );
    // ...and its terrain and blocks are those chunks' alone
    for (const terrain of roamEvents[0]!.terrain) {
      expect(terrain.origin[0]).toBeGreaterThanOrEqual((1 + r) * chunk_size - 1e-6);
    }
  });

  test("admin terrain queries are answered with generated chunks anywhere", () => {
    const harness = makeHarness();
    const adminUid = crypto.randomUUID();
    harness.runTick({
      terrain_queries: [
        {
          type: "queryTerrain",
          ranges: [{ min: [20, 20], max: [21, 21] }],
          world: exampleWorld,
          uid: adminUid,
          is_admin: true,
        },
      ],
    });

    expect(harness.terrainEvents.length).toBe(1);
    // The answer goes to the requesting admin only
    expect(harness.terrainRecipients[0]).toBe(adminUid);
    const generatedChunkIds = harness.generatedChunks.map(
      (chunk) => chunk.chunk_id,
    );
    expect(generatedChunkIds.sort()).toEqual([
      "(20,20)",
      "(20,21)",
      "(21,20)",
      "(21,21)",
    ]);
    for (const chunkId of ["(20,20)", "(20,21)", "(21,20)", "(21,21)"]) {
      expect(
        harness.state.terrain.chunks[chunkId as `(${number},${number})`],
      ).toBeDefined();
    }
  });

  test("a non-admin query with no position in the world answers nothing", () => {
    const harness = makeHarness();
    harness.runTick({
      terrain_queries: [
        {
          type: "queryTerrain",
          ranges: [{ min: [20, 20], max: [21, 21] }],
          world: exampleWorld,
          uid: crypto.randomUUID(),
          is_admin: false,
        },
      ],
    });

    expect(harness.terrainEvents.length).toBe(0);
    expect(harness.generatedChunks.length).toBe(0);
  });

  test("non-admin queries are clamped to the render distance cap around the player", () => {
    const harness = makeHarness();
    harness.runTick({ inputs: [JOIN_REQUEST] });
    let spawnTicks = 0;
    while (
      !harness.state.player_positions[JOIN_REQUEST.uid] &&
      spawnTicks < 5 * server_config.respawn_time
    ) {
      harness.runTick();
      spawnTicks++;
    }
    expect(harness.state.player_positions[JOIN_REQUEST.uid]).toBeDefined();

    const eventsBeforeQuery = harness.terrainEvents.length;
    const cap = server_config.client_max_render_distance;
    // The allowed square is centered on the chunk the player stands in
    const playerChunkX = Math.floor(
      harness.state.player_positions[JOIN_REQUEST.uid]!.position[0] /
        server_config.chunk_size,
    );
    // One range entirely beyond the cap, one straddling it: the former is
    // dropped, the latter is answered clamped to the allowed square.
    harness.runTick({
      terrain_queries: [
        {
          type: "queryTerrain",
          ranges: [
            { min: [playerChunkX + cap + 5, 0], max: [playerChunkX + cap + 6, 0] },
            { min: [playerChunkX + cap - 1, 0], max: [playerChunkX + cap + 3, 0] },
          ],
          world: exampleWorld,
          uid: JOIN_REQUEST.uid,
          is_admin: false,
        },
      ],
    });

    expect(harness.terrainEvents.length).toBe(eventsBeforeQuery + 1);
    const answered = harness.terrainEvents[harness.terrainEvents.length - 1]!;
    const answeredChunkIds = (answered.chunks ?? []).map(
      ([x, y]) => `(${x},${y})`,
    );
    // Chunks past the cap are dropped and never load
    expect(answeredChunkIds).toContain(`(${playerChunkX + cap - 1},0)`);
    expect(answeredChunkIds).toContain(`(${playerChunkX + cap},0)`);
    expect(answeredChunkIds).not.toContain(`(${playerChunkX + cap + 1},0)`);
    expect(answeredChunkIds).not.toContain(`(${playerChunkX + cap + 5},0)`);
    expect(
      harness.state.terrain.chunks[
        `(${playerChunkX + cap + 5},0)` as `(${number},${number})`
      ],
    ).toBeUndefined();
  });
});
