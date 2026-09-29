import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";
import { countMobsOfType } from "@/Combat/mob-spawn-pool";
import { MOB_DAYLIGHT_DESPAWN_DISTANCE } from "@/Combat/combat-constants";
import { BEAR_MAX_PER_WORLD, BEAR_MEAT_DROP_RANGE, BEAR_VARIANTS } from "@/Combat/bear-mob-type";
import { RABBIT_VARIANTS } from "@/Combat/animal-mob-types";
import { DefaultCharacterAppearance } from "@/player";
import { MIDNIGHT_PHASE, NOON_PHASE } from "@/WorldTime";
import { getMobDespawnDistance } from "./simulation/despawn-distant-mobs";
import { dropMobLoot } from "./simulation/apply-mob-loot";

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

/** A builder with one spawned player at the origin. */
function worldWithPlayer(): {
  builder: LorahworldServerGameStateBuilder;
  state: ILorahworldServerGameState;
  uid: string;
} {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  const uid: string = crypto.randomUUID();
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = [0, 0, 0];
  return { builder, state: builder.exportState(), uid };
}

function mobAt(mob_type_id: MobTypeId, position: [number, number, number]): ServerMobState {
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

function runSpawnAttempts(
  builder: LorahworldServerGameStateBuilder,
  state: ILorahworldServerGameState,
  count: number,
): void {
  builder.maybeSpawnMobs();
  for (let attempt = 0; attempt < count; attempt++) {
    state.server_tick = state.next_mob_spawn_tick!;
    builder.maybeSpawnMobs();
  }
}

const bearIds = BEAR_VARIANTS.map((variant) => variant.variant_id) as readonly string[];
const rabbitIds = RABBIT_VARIANTS.map((variant) => variant.variant_id) as readonly string[];

describe("Bears", () => {
  test("come out by day in their coats, never more than their own cap", () => {
    const { builder, state } = worldWithPlayer();
    builder.setDaylightCycle(NOON_PHASE);
    // About one roll in six is a bear: plenty of attempts to hit the cap
    runSpawnAttempts(builder, state, 200);
    const mobs = Object.values(state.mobs);
    expect(countMobsOfType(mobs, "bear")).toBe(BEAR_MAX_PER_WORLD);
    for (const mob of mobs) {
      if (mob.mob_type_id === "bear") {
        expect(bearIds).toContain(mob.variant_id!);
      } else if (mob.mob_type_id === "rabbit") {
        expect(rabbitIds).toContain(mob.variant_id!);
      } else {
        expect(mob.variant_id).toBeUndefined();
      }
    }
    expect(isValidGameState(state)).toBeTrue();
  });

  test("stay out of a peaceful world, and out of the night", () => {
    const peaceful = worldWithPlayer();
    peaceful.state.mob_spawning = "peaceful";
    peaceful.builder.setDaylightCycle(NOON_PHASE);
    runSpawnAttempts(peaceful.builder, peaceful.state, 60);
    expect(countMobsOfType(Object.values(peaceful.state.mobs), "bear")).toBe(0);

    const night = worldWithPlayer();
    night.builder.setDaylightCycle(MIDNIGHT_PHASE);
    runSpawnAttempts(night.builder, night.state, 60);
    expect(countMobsOfType(Object.values(night.state.mobs), "bear")).toBe(0);
  });

  test("charge a player who comes close, and maul them", () => {
    const { builder, state, uid } = worldWithPlayer();
    const bear = mobAt("bear", [0, 0, 5]);
    state.mobs[bear.mob_id] = bear;
    const health = state.player_states[uid]!.health;

    builder.updateMobs();
    expect(bear.target_uid).toBe(uid);
    // Charging at its full speed, straight at the player (-z)
    expect(bear.velocity[2]).toBeCloseTo(-getMobTypeDefinition("bear").move_speed, 1);

    bear.position = [0, 0, 1.5];
    state.server_tick += 1;
    builder.updateMobs();
    expect(state.player_states[uid]!.health).toBeLessThan(health);
  });

  test("leave be a player outside their aggro radius", () => {
    const { builder, state, uid } = worldWithPlayer();
    const definition = getMobTypeDefinition("bear");
    const bear = mobAt("bear", [0, 0, definition.aggro_radius + 3]);
    state.mobs[bear.mob_id] = bear;
    builder.updateMobs();
    expect(bear.target_uid).toBeUndefined();
    expect(state.player_states[uid]!.health).toBe(state.player_states[uid]!.max_health);
  });

  test("are creatures of the day: dawn does not clear them away", () => {
    expect(getMobDespawnDistance(mobAt("bear", [0, 0, 0]), false)).toBeGreaterThan(
      MOB_DAYLIGHT_DESPAWN_DISTANCE,
    );
  });

  test("drop the most meat of any animal", () => {
    const { state } = worldWithPlayer();
    const ids = dropMobLoot(
      { state, config, logger, livingPlayers: [], log: () => {}, roll: () => 0 },
      { mob_type_id: "bear", position: [3, 0, 3] },
    );
    expect(ids.map((id) => state.dropped_items[id]!.item)).toEqual([
      expect.objectContaining({ item_type_id: "meat", quantity: BEAR_MEAT_DROP_RANGE[0] }),
    ]);
  });
});
