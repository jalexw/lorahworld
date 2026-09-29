import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { MobTypeId } from "@/Combat/MobType";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { countMobsByTemperament } from "@/Combat/mob-spawn-pool";
import {
  MAX_HOSTILE_MOBS_PER_WORLD,
  MAX_PASSIVE_MOBS_PER_WORLD,
  MOB_DAYLIGHT_DESPAWN_DISTANCE,
  MOB_DESPAWN_AFTER_SECONDS,
  MOB_FLEE_SECONDS,
  MOB_SPAWN_MIN_RADIUS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { DefaultCharacterAppearance } from "@/player";
import { MIDNIGHT_PHASE, NOON_PHASE } from "@/WorldTime";
import { findMobSpawnSpot, isClearOfPlayers } from "./simulation/mob-spawn-placement";
import { getMobDespawnDistance } from "./simulation/despawn-distant-mobs";
import { dropMobLoot } from "./simulation/apply-mob-loot";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";

const config = MockServerConfig;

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

/** A builder with spawned players pinned where the test wants them. */
function worldWithPlayersAt(
  ...positions: [number, number, number][]
): { builder: LorahworldServerGameStateBuilder; state: ILorahworldServerGameState; uids: string[] } {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  const uids: string[] = positions.map(() => crypto.randomUUID());
  for (const [index, uid] of uids.entries()) {
    builder.joinGame(joinRequestFor(uid));
    builder.spawnPlayerImmediate(uid);
    builder.exportState().player_positions[uid]!.position = positions[index]!;
  }
  return { builder, state: builder.exportState(), uids };
}

function mobAt(
  mob_type_id: MobTypeId,
  position: [number, number, number],
  overrides: Partial<ServerMobState> = {},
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
    ...overrides,
  };
}

/** Run spawn attempts until `count` of them have come due. */
function runSpawnAttempts(
  builder: LorahworldServerGameStateBuilder,
  state: ILorahworldServerGameState,
  count: number,
): void {
  builder.maybeSpawnMobs(); // schedules the first attempt
  for (let attempt = 0; attempt < count; attempt++) {
    state.server_tick = state.next_mob_spawn_tick!;
    builder.maybeSpawnMobs();
  }
}

const temperamentsOf = (state: ILorahworldServerGameState): Set<string> =>
  new Set(Object.values(state.mobs).map((mob) => getMobTypeDefinition(mob.mob_type_id).temperament));

describe("Spawning by the light", () => {
  test("only monsters spawn in the dark", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    builder.setDaylightCycle(MIDNIGHT_PHASE);
    runSpawnAttempts(builder, state, 8);
    expect(Object.keys(state.mobs).length).toBeGreaterThan(0);
    expect(temperamentsOf(state)).toEqual(new Set(["hostile"]));
    expect(isValidGameState(state)).toBeTrue();
  });

  test("by day the animals spawn up to their own cap, and nothing of the dark does", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    builder.setDaylightCycle(NOON_PHASE);
    // Enough attempts that the odd bear roll cannot starve the animals
    runSpawnAttempts(builder, state, MAX_PASSIVE_MOBS_PER_WORLD * 10);
    const mobs = Object.values(state.mobs);
    expect(countMobsByTemperament(mobs).passive).toBe(MAX_PASSIVE_MOBS_PER_WORLD);
    for (const mob of mobs) {
      // The only hostile thing out by day is a bear (see Bears.test.ts)
      expect(getMobTypeDefinition(mob.mob_type_id).spawns_in).toBe("daylight");
    }
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a cavern breeds monsters at noon", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    state.atmosphere = "cavern";
    builder.setDaylightCycle(NOON_PHASE);
    runSpawnAttempts(builder, state, 4);
    expect(temperamentsOf(state)).toEqual(new Set(["hostile"]));
  });

  test("a full house of monsters does not keep the animals out by day", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    for (let index = 0; index < MAX_HOSTILE_MOBS_PER_WORLD; index++) {
      const slime = mobAt("slime", [60 + index, 0, 0]);
      state.mobs[slime.mob_id] = slime;
    }
    builder.setDaylightCycle(NOON_PHASE);
    // A roll landing on the bear finds no hostile room and spawns nothing,
    // so give the animals a few rolls
    runSpawnAttempts(builder, state, 12);
    const counts = countMobsByTemperament(Object.values(state.mobs));
    expect(counts.passive).toBeGreaterThan(0);
    expect(counts.hostile).toBe(MAX_HOSTILE_MOBS_PER_WORLD);
  });

  test("the game loop's clock is stamped onto the state, normalized into [0, 1)", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    builder.setDaylightCycle(1.25);
    expect(state.daylight_cycle).toBeCloseTo(NOON_PHASE);
    expect(isValidGameState(state)).toBeTrue();
  });
});

describe("Where mobs spawn", () => {
  test("never nearer than the spawn ring's inner radius to any living player", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0], [30, 0, 0], [0, 0, -30]);
    builder.setDaylightCycle(MIDNIGHT_PHASE);
    for (let round = 0; round < 40; round++) {
      state.mobs = {};
      runSpawnAttempts(builder, state, 1);
      for (const mob of Object.values(state.mobs)) {
        for (const uid of state.users) {
          const player = state.player_positions[uid]!.position;
          expect(
            Math.hypot(player[0] - mob.position[0], player[2] - mob.position[2]),
          ).toBeGreaterThanOrEqual(MOB_SPAWN_MIN_RADIUS);
        }
      }
    }
  });

  test("a spot too close to another player is skipped for the next one", () => {
    const { state, uids } = worldWithPlayersAt([0, 0, 0], [0, 0, 30]);
    expect(isClearOfPlayers(state, uids, 0, 30)).toBeFalse();
    expect(isClearOfPlayers(state, uids, 0, -30)).toBeTrue();
    // Each attempt rolls an anchor, an angle and a radius: first the first
    // player at angle 0 (+z, 28 units out — right onto the second player),
    // then the first player again at a half turn (-z), which is clear
    const pinnedRolls = (): (() => number) => {
      const rolls = [0, 0, 0.25, 0, 0.5, 0.25];
      return () => rolls.shift() ?? 0;
    };
    // Were the first player alone, the first spot would do
    expect(findMobSpawnSpot(state, [uids[0]!], pinnedRolls())!.z).toBeCloseTo(28);
    expect(findMobSpawnSpot(state, uids, pinnedRolls())!.z).toBeCloseTo(-28);
  });
});

describe("Dawn clears the night's monsters", () => {
  const despawnTicks = secondsToTicks(MOB_DESPAWN_AFTER_SECONDS, config.tickrate);

  test("by day an idle monster out of reach despawns; at night it stays", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    const slime = mobAt("slime", [MOB_DAYLIGHT_DESPAWN_DISTANCE + 2, 0, 0]);
    state.mobs[slime.mob_id] = slime;

    builder.setDaylightCycle(MIDNIGHT_PHASE);
    builder.maybeDespawnDistantMobs();
    expect(slime.far_from_players_since_tick).toBeUndefined();

    builder.setDaylightCycle(NOON_PHASE);
    builder.maybeDespawnDistantMobs();
    expect(slime.far_from_players_since_tick).toBe(state.server_tick);
    state.server_tick += despawnTicks;
    builder.maybeDespawnDistantMobs();
    expect(state.mobs[slime.mob_id]).toBeUndefined();
    expect(builder.drainCombatLog()).toContainEqual(
      expect.objectContaining({ kind: "mobDespawned", reason: "despawned" }),
    );
  });

  test("guards, animals and monsters still fighting are left alone by day", () => {
    const guard = mobAt("goblin", [40, 0, 0], { home_position: [40, 0, 0] });
    const deer = mobAt("deer", [40, 0, 0]);
    const chaser = mobAt("imp", [5, 0, 0]);
    expect(getMobDespawnDistance(guard, false)).toBeGreaterThan(MOB_DAYLIGHT_DESPAWN_DISTANCE);
    expect(getMobDespawnDistance(deer, false)).toBeGreaterThan(MOB_DAYLIGHT_DESPAWN_DISTANCE);
    expect(getMobDespawnDistance(mobAt("slime", [0, 0, 0]), false)).toBe(
      MOB_DAYLIGHT_DESPAWN_DISTANCE,
    );
    expect(getMobDespawnDistance(mobAt("slime", [0, 0, 0]), true)).toBeGreaterThan(
      MOB_DAYLIGHT_DESPAWN_DISTANCE,
    );

    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    for (const mob of [guard, deer, chaser]) {
      state.mobs[mob.mob_id] = mob;
    }
    builder.setDaylightCycle(NOON_PHASE);
    builder.maybeDespawnDistantMobs();
    state.server_tick += despawnTicks;
    builder.maybeDespawnDistantMobs();
    expect(Object.keys(state.mobs).sort()).toEqual(
      [guard.mob_id, deer.mob_id, chaser.mob_id].sort(),
    );
  });
});

describe("Animals", () => {
  test("never attack, even with a player right beside them", () => {
    const { builder, state, uids } = worldWithPlayersAt([0, 0, 0]);
    const deer = mobAt("deer", [0.5, 0, 0.5]);
    state.mobs[deer.mob_id] = deer;
    const health = state.player_states[uids[0]!]!.health;
    for (let tick = 0; tick < config.tickrate * 3; tick++) {
      builder.updateMobs();
      state.server_tick += 1;
    }
    expect(state.player_states[uids[0]!]!.health).toBe(health);
    expect(deer.target_uid).toBeUndefined();
  });

  test("bolt away from whoever hurts them, then calm down", () => {
    const { builder, state, uids } = worldWithPlayersAt([0, 0, 0]);
    const deer = mobAt("deer", [0, 0, 2]);
    state.mobs[deer.mob_id] = deer;
    const swing: MeleeAttackRequest = {
      type: "meleeAttack",
      uid: uids[0]!,
      yaw: 0,
      timestamp: 1,
    };
    builder.applyMeleeAttack(swing);
    expect(deer.health).toBeLessThan(getMobTypeDefinition("deer").max_health);
    expect(deer.fleeing?.from).toEqual({ kind: "player", uid: uids[0]! });

    const fleeTicks = secondsToTicks(MOB_FLEE_SECONDS, config.tickrate);
    for (let tick = 0; tick < fleeTicks - 1; tick++) {
      state.server_tick += 1;
      builder.updateMobs();
    }
    // Ran straight away (+z) at its full speed
    const distance = Math.hypot(deer.position[0], deer.position[2]);
    const expected = 2 + (getMobTypeDefinition("deer").move_speed * (fleeTicks - 1)) / config.tickrate;
    expect(distance).toBeCloseTo(expected, 1);
    expect(deer.position[2]).toBeGreaterThan(2);
    expect(isValidGameState(state)).toBeTrue();

    state.server_tick += 1;
    builder.updateMobs();
    expect(deer.fleeing).toBeUndefined();
  });

  test("stop to graze now and then while wandering", () => {
    const { builder, state } = worldWithPlayersAt([0, 0, 0]);
    let idled = 0;
    let walked = 0;
    for (let round = 0; round < 200; round++) {
      const rabbit = mobAt("rabbit", [50, 0, 50]);
      state.mobs = { [rabbit.mob_id]: rabbit };
      builder.updateMobs();
      if (rabbit.wander_idle) {
        idled += 1;
        expect(rabbit.velocity).toEqual([0, 0, 0]);
      } else {
        walked += 1;
      }
    }
    expect(idled).toBeGreaterThan(0);
    expect(walked).toBeGreaterThan(0);
  });

  test("are the world's source of meat", () => {
    const { state } = worldWithPlayersAt([0, 0, 0]);
    const ids = dropMobLoot(
      { state, config, logger, livingPlayers: [], log: () => {}, roll: () => 0 },
      { mob_type_id: "deer", position: [3, 0, 3] },
    );
    expect(ids.map((id) => state.dropped_items[id]!.item.item_type_id)).toEqual(["meat"]);
    const rabbitIds = dropMobLoot(
      { state, config, logger, livingPlayers: [], log: () => {}, roll: () => 0 },
      { mob_type_id: "rabbit", position: [3, 0, 3] },
    );
    expect(rabbitIds.map((id) => state.dropped_items[id]!.item)).toEqual([
      expect.objectContaining({ item_type_id: "meat", quantity: 1 }),
    ]);
  });
});
