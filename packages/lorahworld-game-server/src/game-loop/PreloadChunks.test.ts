import { describe, expect, test } from "bun:test";
import ServerConfigLoader from "@/tests/test-config";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import { createDefaultGameState } from "@lorahworld/common/GameState";
import { createTickTerrainMap } from "./broadcast-terrain-data";
import { PRELOAD_RING_CHUNKS, preloadChunksAroundPlayers } from "./preload-chunks";

const config = ServerConfigLoader.load();
const R: number = config.chunk_render_distance;
const UID = "11111111-1111-4111-8111-111111111111";

/** A world whose pushed square around the origin is generated, with a player standing in it. */
function worldWithPlayer() {
  const state = structuredClone(createDefaultGameState("preload-test"));
  const map = createTickTerrainMap({ state, config, world_id: state.world, terrain_generator: "flat_v1" });
  for (let x = -R; x <= R; x++) {
    for (let y = -R; y <= R; y++) {
      map.loadChunkTerrains(new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: config.chunk_size }));
    }
  }
  state.player_positions[UID] = {
    uid: UID,
    position: [5, 0, 5],
    velocity: [0, 0, 0],
  } as (typeof state.player_positions)[string];
  return state;
}

describe("preloadChunksAroundPlayers", () => {
  test("generates the ring beyond the pushed square, reporting each chunk", () => {
    const state = worldWithPlayer();
    const reported: string[] = [];
    const generated = preloadChunksAroundPlayers({
      state,
      config,
      world_id: state.world,
      terrain_generator: "flat_v1",
      onChunkGenerated: (chunk) => reported.push(chunk.chunk_id),
      budget_ms: Number.POSITIVE_INFINITY,
      now: () => 0,
    });
    const ring = R + PRELOAD_RING_CHUNKS;
    expect(generated).toBe((2 * ring + 1) ** 2 - (2 * R + 1) ** 2);
    expect(reported).toHaveLength(generated);
    expect(state.terrain.chunks[`(${ring},${-ring})`]).toBeDefined();
    expect(state.terrain.chunks[`(${ring + 1},0)`]).toBeUndefined();
    // Nothing left to do until the player moves on
    expect(
      preloadChunksAroundPlayers({ state, config, world_id: state.world, budget_ms: 100, now: () => 0 }),
    ).toBe(0);
  });

  test("stops starting chunks once the budget is spent, and resumes next time", () => {
    const state = worldWithPlayer();
    let clock = 0;
    const tick = () =>
      preloadChunksAroundPlayers({
        state,
        config,
        world_id: state.world,
        terrain_generator: "flat_v1",
        budget_ms: 3,
        // Every generated chunk costs a millisecond
        now: () => clock++,
      });
    const first = tick();
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(5);
    let total = first;
    for (let n = 0; n < 100 && total < 4 * (2 * R + 2); n++) {
      clock = 0;
      total += tick();
    }
    expect(total).toBe((2 * (R + 1) + 1) ** 2 - (2 * R + 1) ** 2);
  });

  test("a zero budget generates nothing", () => {
    const state = worldWithPlayer();
    expect(
      preloadChunksAroundPlayers({ state, config, world_id: state.world, budget_ms: 0, now: () => 0 }),
    ).toBe(0);
  });

  test("reaches past each client's render distance when its queries reach further", () => {
    const state = worldWithPlayer();
    const queried: number = R + 3;
    const generated = preloadChunksAroundPlayers({
      state,
      config,
      world_id: state.world,
      terrain_generator: "flat_v1",
      budget_ms: Number.POSITIVE_INFINITY,
      now: () => 0,
      queryRadius: (uid) => (uid === UID ? queried : undefined),
    });
    const ring = queried + PRELOAD_RING_CHUNKS;
    expect(generated).toBe((2 * ring + 1) ** 2 - (2 * R + 1) ** 2);
    expect(state.terrain.chunks[`(${-ring},${ring})`]).toBeDefined();
    expect(state.terrain.chunks[`(${ring + 1},0)`]).toBeUndefined();
  });

  test("resumes in the ring it ran out of budget in, not from the player's feet", () => {
    const state = worldWithPlayer();
    const looked: string[] = [];
    const chunks = state.terrain.chunks;
    // Count every lookup of the chunk record
    state.terrain.chunks = new Proxy(chunks, {
      get: (target, key, receiver) => {
        if (typeof key === "string") looked.push(key);
        return Reflect.get(target, key, receiver);
      },
    });
    let clock = 0;
    const tick = () =>
      preloadChunksAroundPlayers({
        state,
        config,
        world_id: state.world,
        terrain_generator: "flat_v1",
        budget_ms: 1,
        now: () => clock++,
      });
    tick();
    looked.length = 0;
    clock = 0;
    tick();
    // The second pass starts in the outer ring: no lookups of the generated square
    expect(looked.length).toBeLessThanOrEqual(8 * (R + 1));
    expect(looked).not.toContain("(0,0)");
  });
});
