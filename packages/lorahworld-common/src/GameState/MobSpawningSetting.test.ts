import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import { DefaultCharacterAppearance } from "@/player";
import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";
import { MOB_SPAWN_INTERVAL_SECONDS, secondsToTicks } from "@/Combat/combat-constants";
import { applyMobSpawningSetting } from "./simulation/apply-set-mob-spawning";
import { isAdminWorldCommand } from "./admin-world-commands";
import createDefaultGameState from "./createDefaultGameState";
import { MIDNIGHT_PHASE, NOON_PHASE } from "@/WorldTime";

const config = MockServerConfig;
const PLAYER_UID = "11111111-1111-1111-1111-111111111111";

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

function slimeAt(position: [number, number, number]): ServerMobState {
  return mobAt("slime", position);
}

function mobAt(
  mob_type_id: MobTypeId,
  position: [number, number, number],
): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id,
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition(mob_type_id).max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
  };
}

/** A standard world with one living player and a couple of slimes and a deer in it. */
function builderWithMobs(): {
  builder: LorahworldServerGameStateBuilder;
  state: ILorahworldServerGameState;
  mobs: ServerMobState[];
  deer: ServerMobState;
} {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  builder.exportState().mob_spawning = "standard";
  builder.joinGame(joinRequestFor(PLAYER_UID));
  builder.spawnPlayerImmediate(PLAYER_UID);
  const state = builder.exportState();
  const mobs = [slimeAt([3, 0, 3]), slimeAt([-4, 0, 2])];
  const deer = mobAt("deer", [5, 0, -5]);
  for (const mob of [...mobs, deer]) {
    state.mobs[mob.mob_id] = mob;
  }
  return { builder, state, mobs, deer };
}

/** Run the spawner well past several of its intervals. */
function runSpawnerFor(
  builder: LorahworldServerGameStateBuilder,
  state: ILorahworldServerGameState,
  intervals: number,
): void {
  const spawnInterval: number = secondsToTicks(
    MOB_SPAWN_INTERVAL_SECONDS,
    config.tickrate,
  );
  for (let i = 0; i < spawnInterval * intervals; i++) {
    state.server_tick += 1;
    builder.maybeSpawnMobs();
  }
}

describe("applyMobSpawningSetting", () => {
  test("switching to peaceful clears every monster, logging each as despawned, and keeps the animals", () => {
    const state = createDefaultGameState("example", { mob_spawning: "standard" });
    const mobs = [slimeAt([1, 0, 1]), slimeAt([2, 0, 2]), slimeAt([3, 0, 3])];
    const rabbit = mobAt("rabbit", [4, 0, 4]);
    for (const mob of [...mobs, rabbit]) {
      state.mobs[mob.mob_id] = mob;
    }
    state.next_mob_spawn_tick = 500;
    const log: TCombatLogEntry[] = [];

    const result = applyMobSpawningSetting({
      state,
      log: (entry) => log.push(entry),
      mob_spawning: "peaceful",
    });

    expect(result.previous).toBe("standard");
    expect(result.mob_spawning).toBe("peaceful");
    expect([...result.cleared_mob_ids].sort()).toEqual(
      mobs.map((mob) => mob.mob_id).sort(),
    );
    expect(state.mob_spawning).toBe("peaceful");
    expect(Object.keys(state.mobs)).toEqual([rabbit.mob_id]);
    expect(state.next_mob_spawn_tick).toBeUndefined();
    expect(log).toHaveLength(3);
    for (const entry of log) {
      expect(entry.kind).toBe("mobDespawned");
      if (entry.kind === "mobDespawned") {
        expect(entry.reason).toBe("despawned");
        expect(entry.mob_type_id).toBe("slime");
      }
    }
    expect(isValidGameState(state)).toBeTrue();
  });

  test("switching to no-mobs clears every mob, animals included", () => {
    const state = createDefaultGameState("example", { mob_spawning: "peaceful" });
    const mobs = [slimeAt([1, 0, 1]), mobAt("deer", [2, 0, 2]), mobAt("rabbit", [3, 0, 3])];
    for (const mob of mobs) {
      state.mobs[mob.mob_id] = mob;
    }
    const log: TCombatLogEntry[] = [];

    const result = applyMobSpawningSetting({
      state,
      log: (entry) => log.push(entry),
      mob_spawning: "no-mobs",
    });

    expect(result.previous).toBe("peaceful");
    expect([...result.cleared_mob_ids].sort()).toEqual(
      mobs.map((mob) => mob.mob_id).sort(),
    );
    expect(state.mobs).toEqual({});
    expect(log.map((entry) => entry.kind)).toEqual([
      "mobDespawned",
      "mobDespawned",
      "mobDespawned",
    ]);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("switching to standard keeps the mobs and only resets the spawn timer", () => {
    const state = createDefaultGameState("example", { mob_spawning: "peaceful" });
    const mob = slimeAt([1, 0, 1]);
    state.mobs[mob.mob_id] = mob;
    const log: TCombatLogEntry[] = [];

    const result = applyMobSpawningSetting({
      state,
      log: (entry) => log.push(entry),
      mob_spawning: "standard",
    });

    expect(result).toEqual({
      previous: "peaceful",
      mob_spawning: "standard",
      cleared_mob_ids: [],
    });
    expect(state.mob_spawning).toBe("standard");
    expect(Object.keys(state.mobs)).toEqual([mob.mob_id]);
    expect(log).toHaveLength(0);
  });

  test("re-applying the current setting changes nothing", () => {
    const state = createDefaultGameState("example", { mob_spawning: "peaceful" });
    const log: TCombatLogEntry[] = [];
    const result = applyMobSpawningSetting({
      state,
      log: (entry) => log.push(entry),
      mob_spawning: "peaceful",
    });
    expect(result).toEqual({
      previous: "peaceful",
      mob_spawning: "peaceful",
      cleared_mob_ids: [],
    });
    expect(log).toHaveLength(0);
  });
});

describe("Game state builder applySetMobSpawning", () => {
  test("a world flipped to peaceful drops its monsters and never spawns another, but keeps its animals", () => {
    const { builder, state, mobs, deer } = builderWithMobs();

    const result = builder.applySetMobSpawning({
      type: "setMobSpawning",
      mob_spawning: "peaceful",
    });
    expect(result.cleared_mob_ids).toHaveLength(mobs.length);
    expect(Object.keys(state.mobs)).toEqual([deer.mob_id]);

    const despawns = builder
      .drainCombatLog()
      .filter((entry) => entry.kind === "mobDespawned");
    expect(despawns).toHaveLength(mobs.length);

    // Through the night a peaceful world spawns nothing at all (the dark
    // only brings out monsters)...
    builder.setDaylightCycle(MIDNIGHT_PHASE);
    runSpawnerFor(builder, state, 3);
    expect(Object.keys(state.mobs)).toEqual([deer.mob_id]);

    // ...and by day it grazes: only animals come
    builder.setDaylightCycle(NOON_PHASE);
    runSpawnerFor(builder, state, 3);
    expect(Object.keys(state.mobs).length).toBeGreaterThan(1);
    for (const mob of Object.values(state.mobs)) {
      expect(getMobTypeDefinition(mob.mob_type_id).temperament).toBe("passive");
    }
  });

  test("a world flipped to no-mobs drops every mob and never spawns another, day or night", () => {
    const { builder, state, mobs, deer } = builderWithMobs();

    const result = builder.applySetMobSpawning({
      type: "setMobSpawning",
      mob_spawning: "no-mobs",
    });
    expect([...result.cleared_mob_ids].sort()).toEqual(
      [...mobs, deer].map((mob) => mob.mob_id).sort(),
    );
    expect(state.mobs).toEqual({});

    for (const phase of [MIDNIGHT_PHASE, NOON_PHASE]) {
      builder.setDaylightCycle(phase);
      runSpawnerFor(builder, state, 3);
      expect(state.mobs).toEqual({});
      expect(state.next_mob_spawn_tick).toBeUndefined();
    }
  });

  test("a world flipped back to standard starts its spawn interval fresh", () => {
    const { builder, state } = builderWithMobs();
    builder.applySetMobSpawning({ type: "setMobSpawning", mob_spawning: "no-mobs" });
    state.server_tick += 1;
    builder.applySetMobSpawning({ type: "setMobSpawning", mob_spawning: "standard" });
    expect(state.mob_spawning).toBe("standard");
    expect(state.next_mob_spawn_tick).toBeUndefined();

    // The first spawn check after the switch only schedules the next spawn.
    builder.maybeSpawnMobs();
    expect(state.mobs).toEqual({});
    expect(state.next_mob_spawn_tick).toBe(
      state.server_tick +
        secondsToTicks(MOB_SPAWN_INTERVAL_SECONDS, config.tickrate),
    );
  });
});

describe("isAdminWorldCommand", () => {
  test("recognizes setMobSpawning alongside setWeather", () => {
    expect(
      isAdminWorldCommand({ type: "setMobSpawning", mob_spawning: "peaceful" }),
    ).toBeTrue();
    expect(isAdminWorldCommand({ type: "setWeather", weather: "rain" })).toBeTrue();
    expect(isAdminWorldCommand({ type: "healPlayer" })).toBeFalse();
  });
});
