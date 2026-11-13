import { describe, expect, test } from "bun:test";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import { createDefaultGameState, type ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { OnLoadTerrainEvent, StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { TGameTickInput } from "./TGameTickEvaluator";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import { TerrainQueryQueue } from "./terrain-queries";

const config = ServerConfigLoader.load();
const WORLD = "query-world" as const;
const silent = { log() {}, verbose() {}, warn() {}, error() {} };

/** A world with one spawned player whose terrain queries are answered under `budget_ms`. */
function spawnedPlayerWorld(budget_ms: number) {
  const uid: string = crypto.randomUUID();
  const join: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "querier",
      appearance: DefaultCharacterAppearance,
    },
  };
  const queue = new TerrainQueryQueue();
  const payloads: OnLoadTerrainEvent[] = [];
  const broadcaster = createNoOpGameTickStateBroadcaster({
    terrainLoaded: (event, to_uid) => {
      expect(to_uid).toBe(uid);
      payloads.push(event);
    },
  });
  const world = {
    uid,
    queue,
    payloads,
    state: structuredClone(createDefaultGameState(WORLD)) as ILorahworldServerGameState,
    tick(inputs: readonly TGameTickInput[] = [], terrain_queries: readonly StampedQueryTerrainRequest[] = []): void {
      world.state = gameTick({
        state: world.state,
        inputs,
        terrain_queries,
        terrain_query_queue: queue,
        terrain_query_budget_ms: budget_ms,
        server_config: config,
        world_id: WORLD,
        world_time_epoch_ms: Date.now(),
        broadcaster,
        logger: silent,
      }).state;
    },
    /** The chunk the player stands in. */
    chunk(): [number, number] {
      const [x, , z] = world.state.player_positions[uid]!.position;
      return [Math.floor(x / config.chunk_size), Math.floor(z / config.chunk_size)];
    },
    query(ranges: StampedQueryTerrainRequest["ranges"]): StampedQueryTerrainRequest {
      return { type: "queryTerrain", world: WORLD, ranges, uid, is_admin: false };
    },
  };
  world.tick([join]);
  for (let n = 0; n < 10 * config.respawn_time && !world.state.player_positions[uid]; n++) {
    world.tick();
  }
  expect(world.state.player_positions[uid]).toBeDefined();
  payloads.length = 0;
  return world;
}

const R: number = config.chunk_render_distance;
const CAP: number = config.client_max_render_distance;

describe("terrain queries answered over several ticks", () => {
  test("a zero budget sends one chunk a tick, nearest first, each chunk once", () => {
    const world = spawnedPlayerWorld(0);
    const [cx, cy] = world.chunk();
    const far: [number, number] = [cx + R + 4, cy];
    world.tick([], [world.query([{ min: [cx + R + 1, cy], max: far }])]);
    // A second query, before the first is answered, overlaps what is owed
    world.tick([], [world.query([{ min: [cx + R + 3, cy], max: [cx + R + 4, cy] }])]);
    for (let n = 0; n < 10; n++) {
      world.tick();
    }
    const sent = world.payloads.map((payload) => payload.chunks);
    expect(sent).toEqual([1, 2, 3, 4].map((d) => [[cx + R + d, cy]]));
    expect(world.queue.owedCount()).toBe(0);
    expect(world.queue.queryRadius(world.uid)).toBe(R + 4);
  });

  test("an unlimited budget answers everything in the tick it arrives", () => {
    const world = spawnedPlayerWorld(Number.POSITIVE_INFINITY);
    const [cx, cy] = world.chunk();
    world.tick([], [world.query([{ min: [cx + R + 1, cy - 2], max: [cx + R + 2, cy + 2] }])]);
    expect(world.payloads.flatMap((payload) => payload.chunks ?? [])).toHaveLength(10);
  });

  test("chunks the player has walked out of range of are dropped, never generated", () => {
    const world = spawnedPlayerWorld(0);
    const [cx, cy] = world.chunk();
    world.tick([], [world.query([{ min: [cx + CAP - 3, cy], max: [cx + CAP, cy] }])]);
    expect(world.payloads.flatMap((payload) => payload.chunks ?? [])).toEqual([[cx + CAP - 3, cy]]);
    // Off they go, ten chunks the other way
    const movement = world.state.player_positions[world.uid]!;
    movement.position = [
      movement.position[0] - 10 * config.chunk_size,
      movement.position[1],
      movement.position[2],
    ];
    for (let n = 0; n < 5; n++) {
      world.tick();
    }
    expect(world.queue.owedCount()).toBe(0);
    for (let x = cx + CAP - 2; x <= cx + CAP; x++) {
      expect(world.state.terrain.chunks[`(${x},${cy})`]).toBeUndefined();
    }
  });
});
