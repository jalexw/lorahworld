import { describe, expect, test } from "bun:test";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import type { MobTypeId, ServerMobState } from "@lorahworld/common/Combat";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { AnnounceMobDespawnedEvent } from "@lorahworld/common/SocketEvents";
import type { TGameTickInput } from "./TGameTickInput";
import {
  getWorldDayLengthMs,
  MIDNIGHT_PHASE,
  NOON_PHASE,
} from "@lorahworld/common/WorldTime";
import { isWorldDark } from "@lorahworld/common/Atmosphere";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: console.error,
};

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

function tick(
  state: ILorahworldServerGameState,
  inputs: readonly TGameTickInput[] = [],
  world_time_epoch_ms: number = Date.now(),
): {
  state: ILorahworldServerGameState;
  despawns: AnnounceMobDespawnedEvent[];
} {
  const despawns: AnnounceMobDespawnedEvent[] = [];
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms,
    broadcaster: createNoOpGameTickStateBroadcaster({
      mobDespawned: (e) => despawns.push(e),
    }),
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return { state: result.state, despawns };
}

describe("Game tick admin setMobSpawning", () => {
  test("switching to peaceful clears the world's monsters that same tick and announces each despawn, keeping its animals", () => {
    const initial = createDefaultGameState(DEFAULT_WORLD_ID, {
      mob_spawning: "standard",
    });
    const mobs = [slimeAt([2, 0, 2]), slimeAt([-3, 0, 1])];
    const deer = mobAt("deer", [4, 0, -4]);
    for (const mob of [...mobs, deer]) {
      initial.mobs[mob.mob_id] = mob;
    }

    const { state, despawns } = tick(initial, [
      { type: "setMobSpawning", mob_spawning: "peaceful" },
    ]);

    expect(state.mob_spawning).toBe("peaceful");
    expect(Object.keys(state.mobs)).toEqual([deer.mob_id]);
    expect(despawns.map((e) => e.mob_id).sort()).toEqual(
      mobs.map((mob) => mob.mob_id).sort(),
    );
    for (const despawn of despawns) {
      expect(despawn.reason).toBe("despawned");
      expect(despawn.world).toBe(DEFAULT_WORLD_ID);
    }
  });

  test("switching to no-mobs clears every mob that same tick, animals included", () => {
    const initial = createDefaultGameState(DEFAULT_WORLD_ID, {
      mob_spawning: "peaceful",
    });
    const mobs = [mobAt("deer", [2, 0, 2]), mobAt("rabbit", [-3, 0, 1])];
    for (const mob of mobs) {
      initial.mobs[mob.mob_id] = mob;
    }

    const { state, despawns } = tick(initial, [
      { type: "setMobSpawning", mob_spawning: "no-mobs" },
    ]);

    expect(state.mob_spawning).toBe("no-mobs");
    expect(state.mobs).toEqual({});
    expect(despawns.map((e) => e.mob_id).sort()).toEqual(
      mobs.map((mob) => mob.mob_id).sort(),
    );
  });

  test("switching to standard keeps the mobs in place", () => {
    const initial = createDefaultGameState(DEFAULT_WORLD_ID, {
      mob_spawning: "peaceful",
    });
    const mob = slimeAt([2, 0, 2]);
    initial.mobs[mob.mob_id] = mob;

    const { state, despawns } = tick(initial, [
      { type: "setMobSpawning", mob_spawning: "standard" },
    ]);

    expect(state.mob_spawning).toBe("standard");
    expect(Object.keys(state.mobs)).toEqual([mob.mob_id]);
    expect(despawns).toHaveLength(0);
  });
});

describe("Game tick world light", () => {
  /** The clock epoch that puts the world at `phase` right now. */
  const epochForPhase = (phase: number): number =>
    Date.now() - phase * getWorldDayLengthMs(server_config);

  test("each tick stamps the world's time of day off its clock, so the simulation knows when it is dark", () => {
    const initial = createDefaultGameState(DEFAULT_WORLD_ID);
    const noon = tick(initial, [], epochForPhase(NOON_PHASE)).state;
    expect(noon.daylight_cycle).toBeCloseTo(NOON_PHASE, 2);
    expect(isWorldDark(noon)).toBeFalse();

    const midnight = tick(noon, [], epochForPhase(MIDNIGHT_PHASE)).state;
    expect(midnight.daylight_cycle).toBeCloseTo(MIDNIGHT_PHASE, 2);
    expect(isWorldDark(midnight)).toBeTrue();
  });
});
