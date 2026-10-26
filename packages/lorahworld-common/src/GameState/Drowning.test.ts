import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import isPlayerAlive from "./isPlayerAlive";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import { PLAYER_STAT_MAX_VALUE } from "@/PlayerStats";
import { setPlayerGodMode } from "./simulation";
import {
  BREATH_MAX_SECONDS,
  DROWNING_HIT_FRACTION,
  DROWNING_HIT_INTERVAL_SECONDS,
} from "@/physics/water/breath";
import { MOB_MAX_WADING_DEPTH, mobFootingAt } from "./simulation/mob-movement";
import { worldCollisionForGameState } from "./ground-sampler";

const UID = "11111111-1111-4111-8111-111111111111";
const CHUNK = MockServerConfig.chunk_size;

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

/**
 * A world whose ground near spawn is the floor of a basin under water at 0:
 * `floor` deep over x >= 0, rising to dry land at x = -10 and beyond.
 */
function builderOverWater(floor: number): LorahworldServerGameStateBuilder {
  const state = LorahworldServerGameStateBuilder.defaultGameState("example");
  for (let chunk_x = -3; chunk_x <= 2; chunk_x++) {
    for (let chunk_y = -3; chunk_y <= 2; chunk_y++) {
      const tile = createHeightfieldTerrain({
        id: crypto.randomUUID(),
        terrain_type: "SAND",
        origin_x: chunk_x * CHUNK,
        origin_z: chunk_y * CHUNK,
        width: CHUNK,
        length: CHUNK,
        heightAt: (x) => (x >= 0 ? floor : Math.min(2, floor + (-x * (2 - floor)) / 10)),
        water: { level: 0, frozen: false },
      });
      state.terrain.terrains[tile.id] = tile;
      state.terrain.chunks[`(${chunk_x},${chunk_y})`] = [tile.id];
    }
  }
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state,
    config: MockServerConfig,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  return builder;
}

function holdUnderwater(builder: LorahworldServerGameStateBuilder, seconds: number): void {
  const state = builder.exportState();
  const ticks = Math.round(seconds * MockServerConfig.tickrate);
  for (let i = 0; i < ticks; i++) {
    builder.updateBreath();
    state.server_tick += 1;
  }
}

describe("drowning", () => {
  test("a player on the bottom of deep water holds their breath, then drowns, unmitigated", () => {
    const builder = builderOverWater(-6);
    const state = builder.exportState();
    state.player_positions[UID]!.position = [3, -6, 3];
    state.player_stats[UID]!.defense = PLAYER_STAT_MAX_VALUE;
    const max_health = state.player_states[UID]!.max_health;

    holdUnderwater(builder, BREATH_MAX_SECONDS - 1);
    expect(state.player_states[UID]!.breath).toBeCloseTo(1, 5);
    expect(state.player_states[UID]!.health).toBe(max_health);
    expect(isValidGameState(state)).toBeTrue();

    holdUnderwater(builder, 1 + DROWNING_HIT_INTERVAL_SECONDS * 2.5);
    expect(state.player_states[UID]!.breath).toBe(0);
    expect(state.player_states[UID]!.health).toBeCloseTo(max_health * (1 - 2 * DROWNING_HIT_FRACTION), 5);
    const hits = builder.drainCombatLog().filter((entry) => entry.kind === "entityDamaged");
    expect(hits.length).toBe(2);
    expect(hits[0]).toMatchObject({ target: { kind: "player", uid: UID }, source: { kind: "player", uid: UID } });

    holdUnderwater(builder, DROWNING_HIT_INTERVAL_SECONDS / DROWNING_HIT_FRACTION);
    expect(state.player_states[UID]!.health).toBe(0);
    expect(isPlayerAlive(state, UID)).toBeFalse();
    expect(state.player_last_death[UID]).toBeLessThan(state.server_tick);
  });

  test("wading in the shallows never runs short of breath, and surfacing refills it", () => {
    const builder = builderOverWater(-1);
    const state = builder.exportState();
    state.player_positions[UID]!.position = [3, -1, 3];
    holdUnderwater(builder, BREATH_MAX_SECONDS * 2);
    expect(state.player_states[UID]!.breath).toBeUndefined();

    const deep = builderOverWater(-6);
    const deep_state = deep.exportState();
    deep_state.player_positions[UID]!.position = [3, -6, 3];
    holdUnderwater(deep, 5);
    expect(deep_state.player_states[UID]!.breath).toBeCloseTo(BREATH_MAX_SECONDS - 5, 5);
    deep_state.player_positions[UID]!.position = [-12, 2, 3]; // out on the shore
    holdUnderwater(deep, 2);
    expect(deep_state.player_states[UID]!.breath).toBeUndefined();
  });

  test("a potion of water breathing keeps a player breathing on the bottom", () => {
    const builder = builderOverWater(-6);
    const state = builder.exportState();
    state.player_positions[UID]!.position = [3, -6, 3];
    holdUnderwater(builder, 4);
    expect(state.player_states[UID]!.breath).toBeCloseTo(BREATH_MAX_SECONDS - 4, 5);
    state.player_states[UID]!.status_effects = [
      { effect_id: "water_breathing", expires_tick: state.server_tick + 100_000 },
    ];
    holdUnderwater(builder, BREATH_MAX_SECONDS * 3);
    // Breath came back as if surfaced, and never ran out
    expect(state.player_states[UID]!.breath).toBeUndefined();
    expect(state.player_states[UID]!.health).toBe(state.player_states[UID]!.max_health);
  });

  test("god mode keeps a player from drowning", () => {
    const builder = builderOverWater(-6);
    const state = builder.exportState();
    state.player_positions[UID]!.position = [3, -6, 3];
    setPlayerGodMode(state, UID, true);
    holdUnderwater(builder, BREATH_MAX_SECONDS + 5);
    expect(state.player_states[UID]!.health).toBe(state.player_states[UID]!.max_health);
  });
});

describe("mobs and water", () => {
  test("keep to the shallows, but always wade back out", () => {
    // The shore falls half a block per block from dry land at x = -6 to the
    // basin's floor 3 below the water at x = 0
    const builder = builderOverWater(-3);
    const world = worldCollisionForGameState(builder.exportState(), CHUNK);
    expect(MOB_MAX_WADING_DEPTH).toBeLessThan(1);
    // From the dry shore into the shallows...
    expect(mobFootingAt(world, -5.5, 0, 0.5, 1)).toBeCloseTo(-0.25, 2);
    // ...but not on out of its depth
    expect(mobFootingAt(world, -3, 0, -0.5, 1)).toBeNull();
    // A mob already out of its depth may still head for the shore
    expect(mobFootingAt(world, -1, 0, -3, 1)).toBeCloseTo(-2.5, 2);
  });
});
